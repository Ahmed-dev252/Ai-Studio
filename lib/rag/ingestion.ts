
import { Types } from "mongoose";

import DocumentModel from "@/models/Document";

import { downloadBufferFromR2 } from "@/lib/storage/r2";

import {
  extractPdfPages,
  type ExtractedPage,
} from "./extraction/pdf";

import { extractDocxText } from "./extraction/docx";

import { renderPdfPagesToPng } from "./ocr/pdf-renderer";
import { recognizePdfPages } from "./ocr/tesseract";

import { chunkPages } from "./chunking";

import {
  upsertDocumentChunks,
  deleteStaleDocumentChunks,
} from "@/lib/vector/pinecone";

const MIN_NATIVE_TEXT_LENGTH = 40;

const DEFAULT_MAX_OCR_PAGES = 30;

const CHUNK_MAX_WORDS = 350;
const CHUNK_OVERLAP_WORDS = 50;

// Extract UTF-8 text from TXT files.
function extractTxtText(buffer: Buffer): string {
  const text = new TextDecoder("utf-8", {
    fatal: true,
  }).decode(buffer);

  return text.replace(/^\uFEFF/, "").trim();
}

// Validate OCR page limit.
function getMaxOcrPages(): number {
  const rawValue = process.env.MAX_OCR_PAGES;

  const value =
    rawValue === undefined
      ? DEFAULT_MAX_OCR_PAGES
      : Number(rawValue);

  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error(
      "MAX_OCR_PAGES must be a positive integer."
    );
  }

  return value;
}

// Process a document and prepare it for RAG.
export async function processDocumentForRag(params: {
  documentId: string;
  ownerId: string;
}) {
  const { documentId, ownerId } = params;

  // 1. Validate document ID.
  if (!Types.ObjectId.isValid(documentId)) {
    throw new Error("Invalid document ID.");
  }

  if (!ownerId.trim()) {
    throw new Error("Owner ID is required.");
  }

  // 2. Atomically claim the document for processing.
  // This prevents two requests from processing it simultaneously.
  const document = await DocumentModel.findOneAndUpdate(
    {
      _id: documentId,
      ownerId,
      status: { $ne: "processing" },
    },
    {
      $set: {
        status: "processing",
      },
      $unset: {
        failureReason: 1,
      },
    },
    {
      new: true,
    }
  ).exec();

  if (!document) {
    const existingDocument = await DocumentModel.findOne({
      _id: documentId,
      ownerId,
    })
      .select("status")
      .lean()
      .exec();

    if (!existingDocument) {
      throw new Error("Document not found.");
    }

    if (existingDocument.status === "processing") {
      throw new Error(
        "This document is already processing."
      );
    }

    throw new Error(
      "Unable to start document processing."
    );
  }

  try {
    // 3. Download the private document from Cloudflare R2.
    const buffer = await downloadBufferFromR2(
      document.storageKey
    );

    let pages: ExtractedPage[] = [];

    let extractionMethod:
      | "pdf-text"
      | "ocr"
      | "mixed"
      | "docx"
      | "txt" = "txt";

    let pageCount: number | undefined;

    // 4. Extract text according to document format.
    if (document.mimeType === "application/pdf") {
      // Extract native PDF text.
      const extracted = await extractPdfPages(buffer);

      pages = extracted.pages;
      pageCount = extracted.pageCount;

      // Find scanned pages with insufficient native text.
      const scannedPageNumbers = pages
        .filter(
          (page) =>
            page.text.trim().length <
            MIN_NATIVE_TEXT_LENGTH
        )
        .map((page) => page.pageNumber);

      // Enforce OCR page limit.
      const maxOcrPages = getMaxOcrPages();

      if (scannedPageNumbers.length > maxOcrPages) {
        throw new Error(
          `This document has ${scannedPageNumbers.length} scanned pages. ` +
          `The current OCR limit is ${maxOcrPages} pages.`
        );
      }

      // 5. Render scanned pages and perform OCR.
      if (scannedPageNumbers.length > 0) {
        const images = await renderPdfPagesToPng(
          buffer,
          scannedPageNumbers,
          1.5
        );

        const ocrResults = await recognizePdfPages(images);

        const ocrByPage = new Map(
          ocrResults.map((result) => [
            result.pageNumber,
            result.text,
          ])
        );

        // Add OCR text to the corresponding page.
        pages = pages.map((page) => {
          const ocrText = ocrByPage.get(page.pageNumber);

          if (ocrText && ocrText.trim()) {
            return {
              ...page,
              text: page.text.trim()
                ? `${page.text}\n${ocrText}`
                : ocrText,
            };
          }

          return page;
        });
      }

      // Determine the extraction method.
      extractionMethod =
        scannedPageNumbers.length === 0
          ? "pdf-text"
          : scannedPageNumbers.length === pageCount
            ? "ocr"
            : "mixed";

    } else if (
      document.mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      // Extract DOCX text.
      pages = await extractDocxText(buffer);

      extractionMethod = "docx";
      pageCount = undefined;

    } else if (document.mimeType === "text/plain") {
      // Extract TXT text.
      pages = [
        {
          pageNumber: 1,
          text: extractTxtText(buffer),
        },
      ];

      extractionMethod = "txt";
      pageCount = undefined;

    } else {
      throw new Error("Unsupported document format.");
    }

    // 6. Remove completely empty pages.
    const readablePages = pages.filter(
      (page) => page.text.trim().length > 0
    );

    if (readablePages.length === 0) {
      throw new Error(
        "No readable text was found in this document."
      );
    }

    // 7. Split extracted text into overlapping chunks.
    const chunks = chunkPages(
      readablePages,
      document._id.toString(),
      {
        maxWords: CHUNK_MAX_WORDS,
        overlapWords: CHUNK_OVERLAP_WORDS,
      }
    );

    if (chunks.length === 0) {
      throw new Error(
        "No document chunks were created."
      );
    }

    // 8. Upload chunks to Pinecone Documents API.
    // Pinecone automatically generates embeddings from chunk_text.
    await upsertDocumentChunks({
      ownerId,
      documentId: document._id.toString(),
      fileName: document.originalName,
      chunks,
    });

    // Remove outdated chunks after successful upsert.
    await deleteStaleDocumentChunks({
      ownerId,
      documentId: document._id.toString(),
      keepChunkIds: chunks.map((chunk) => chunk.id),
    });

    // 9. Update document processing status.
    document.status = "ready";
    document.extractionMethod = extractionMethod;
    document.pageCount = pageCount;
    document.chunkCount = chunks.length;

    await document.save();

    // Return processing summary.
    return {
      documentId: document._id.toString(),
      fileName: document.originalName,
      pageCount,
      chunkCount: chunks.length,
      extractionMethod,
      status: "ready" as const,
    };

  } catch (error) {
    // Mark the document as failed.
    document.status = "failed";

    document.failureReason =
      error instanceof Error
        ? error.message.slice(0, 1000)
        : "Unknown processing error.";

    try {
      await document.save();
    } catch (saveError) {
      console.error(
        "Unable to update document failure status:",
        saveError
      );
    }

    console.error("RAG document processing error:", error);

    throw error;
  }
}
