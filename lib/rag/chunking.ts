
import type { ExtractedPage } from "./extraction/pdf";

export interface DocumentChunk {
  id: string;
  text: string;
  pageNumber: number;
  chunkIndex: number;
}

type ChunkingOptions = {
  maxWords?: number;
  overlapWords?: number;
};

export function chunkPages(
  pages: ExtractedPage[],
  documentId: string,
  options: ChunkingOptions = {}
): DocumentChunk[] {
  const maxWords = options.maxWords ?? 350;
  const overlapWords = options.overlapWords ?? 50;

  // 1. Validate document ID.
  if (!documentId.trim()) {
    throw new Error("Document ID is required.");
  }

  // 2. Validate chunk configuration.
  if (
    !Number.isSafeInteger(maxWords) ||
    !Number.isSafeInteger(overlapWords) ||
    maxWords < 1 ||
    overlapWords < 0 ||
    overlapWords >= maxWords
  ) {
    throw new Error("Invalid chunking configuration.");
  }

  // 3. Validate pages.
  if (!Array.isArray(pages)) {
    throw new Error("Invalid document pages.");
  }

  const chunks: DocumentChunk[] = [];

  let globalChunkIndex = 0;

  const step = maxWords - overlapWords;

  // 4. Process each page independently.
  for (const page of pages) {
    if (
      !Number.isSafeInteger(page.pageNumber) ||
      page.pageNumber < 1
    ) {
      throw new Error("Invalid page number.");
    }

    const cleanText = page.text
      .replace(/\s+/g, " ")
      .trim();

    if (!cleanText) continue;

    const words = cleanText.split(" ");

    // 5. Split page text into overlapping chunks.
    for (
      let start = 0;
      start < words.length;
      start += step
    ) {
      const content = words
        .slice(start, start + maxWords)
        .join(" ")
        .trim();

      if (!content) continue;

      chunks.push({
        id: `${documentId}-chunk-${globalChunkIndex}`,
        text: content,
        pageNumber: page.pageNumber,
        chunkIndex: globalChunkIndex,
      });

      globalChunkIndex++;

      if (start + maxWords >= words.length) {
        break;
      }
    }
  }

  return chunks;
}
