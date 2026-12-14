
import { createWorker } from "tesseract.js";

import type { RenderedPage } from "./pdf-renderer";

export interface OCRPage {
  pageNumber: number;
  text: string;
}

export async function recognizePdfPages(
  images: RenderedPage[]
): Promise<OCRPage[]> {
  if (images.length === 0) {
    return [];
  }

  const languages = (
    process.env.OCR_LANGUAGES ?? "eng"
  )
    .split(",")
    .map((language) => language.trim())
    .filter(Boolean);

  const worker = await createWorker(
    languages,
    1
  );

  const results: OCRPage[] = [];

  try {
    // Reuse one OCR worker for all pages.
    for (const page of images) {
      const { data } = await worker.recognize(page.image);

      results.push({
        pageNumber: page.pageNumber,
        text: data.text.trim(),
      });
    }

    return results;
  } finally {
    await worker.terminate();
  }
}
