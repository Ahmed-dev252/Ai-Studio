
import { createCanvas } from "@napi-rs/canvas";

import { loadPdfDocument } from "../extraction/pdf";

export interface RenderedPage {
  pageNumber: number;
  image: Buffer;
}

export async function renderPdfPagesToPng(
  buffer: Buffer,
  pageNumbers: number[],
  scale = 1.5
): Promise<RenderedPage[]> {
  const pdf = await loadPdfDocument(buffer);

  const results: RenderedPage[] = [];

  try {
    for (const pageNumber of pageNumbers) {
      if (
        !Number.isInteger(pageNumber) ||
        pageNumber < 1 ||
        pageNumber > pdf.numPages
      ) {
        throw new Error(`Invalid PDF page number: ${pageNumber}`);
      }

      const page = await pdf.getPage(pageNumber);

      const viewport = page.getViewport({ scale });

      const width = Math.ceil(viewport.width);
      const height = Math.ceil(viewport.height);

      const canvas = createCanvas(width, height);
      const context = canvas.getContext("2d");

      const renderTask = page.render({
        canvas: null,
        canvasContext:
          context as unknown as CanvasRenderingContext2D,
        viewport,
      });

      await renderTask.promise;

      const image = canvas.toBuffer("image/png");

      results.push({
        pageNumber,
        image,
      });

      page.cleanup();
    }

    return results;
  } finally {
    if ("destroy" in pdf && typeof pdf.destroy === "function") {
      await pdf.destroy();
    }
  }

}
