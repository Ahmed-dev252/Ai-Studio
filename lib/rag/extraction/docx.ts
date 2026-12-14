
import mammoth from "mammoth";

import type { ExtractedPage } from "./pdf";

export async function extractDocxText(
  buffer: Buffer
): Promise<ExtractedPage[]> {
  const result = await mammoth.extractRawText({
    buffer,
  });

  const text = result.value
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();

  if (!text) {
    throw new Error("No readable text found in DOCX document.");
  }

  return [
    {
      pageNumber: 1,
      text,
    },
  ];
}
