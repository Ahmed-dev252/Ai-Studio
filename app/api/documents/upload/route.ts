
import { connectDB } from "@/lib/db/mongodb";
import { getCurrentUser } from "@/lib/auth/auth-guard";

import DocumentModel from "@/models/Document";

import {
  uploadBufferToR2,
  deleteR2Object,
} from "@/lib/storage/r2";

import {
  validateDocumentFile,
  UploadValidationError,
} from "@/lib/storage/upload";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  // Check authentication before processing the upload.
  const user = await getCurrentUser();

  if (!user) {
    return Response.json(
      {
        success: false,
        message: "Please login before uploading documents.",
      },
      { status: 401 }
    );
  }

  const limit = await checkRateLimit({ key: `document-upload:${user._id}`, limit: 20, windowMs: 60 * 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds);

  let uploadedKey: string | null = null;

  try {
    const maxBytes =
      Number(process.env.MAX_DOCUMENT_UPLOAD_MB ?? 15) *
      1024 *
      1024;

    const contentLength = Number(
      request.headers.get("content-length") ?? 0
    );

    if (!Number.isFinite(contentLength) || contentLength <= 0 || contentLength > maxBytes + 1024 * 1024) {
      return Response.json(
        {
          success: false,
          message: "Document request is too large.",
        },
        { status: 413 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return Response.json(
        {
          success: false,
          message: "Please select a document.",
        },
        { status: 400 }
      );
    }

    const validated = await validateDocumentFile(file);

    await connectDB();

    // Upload the validated file to private R2 storage.
    const uploaded = await uploadBufferToR2({
      buffer: validated.buffer,
      ownerId: user._id.toString(),
      category: "documents",
      contentType: validated.mimeType,
      extension: validated.extension,
    });

    uploadedKey = uploaded.key;

    // Save only file metadata in MongoDB.
    const document = await DocumentModel.create({
      ownerId: user._id,
      originalName: validated.originalName,
      mimeType: validated.mimeType,
      sizeBytes: validated.sizeBytes,

      storageProvider: "r2",
      storageBucket: uploaded.bucket,
      storageKey: uploaded.key,

      status: "uploaded",
      extractionMethod: "not-started",
      chunkCount: 0,
    });

    return Response.json(
      {
        success: true,
        message: "Document uploaded successfully.",
        document: {
          id: document._id.toString(),
          name: document.originalName,
          mimeType: document.mimeType,
          sizeBytes: document.sizeBytes,
          status: document.status,
          createdAt: document.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    // Roll back the R2 object if MongoDB save fails.
    if (uploadedKey) {
      try {
        await deleteR2Object(uploadedKey);
      } catch (cleanupError) {
        console.error("R2 cleanup error:", cleanupError);
      }
    }

    if (error instanceof UploadValidationError) {
      return Response.json(
        {
          success: false,
          message: error.message,
        },
        { status: error.statusCode }
      );
    }

    console.error("Document upload error:", error);

    return Response.json(
      {
        success: false,
        message: "Document upload failed.",
      },
      { status: 500 }
    );
  }
}
