
import path from "node:path";
import { pathToFileURL } from "node:url";

import {
  getDocument,
  GlobalWorkerOptions,
} from "pdfjs-dist/legacy/build/pdf.mjs";

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

// Resolve PDF.js assets from the installed package.
function getPdfAssetUrl(folder: string): string {
  const fullPath = path.join(
    process.cwd(),
    "node_modules",
    "pdfjs-dist",
    folder
  );

  return pathToFileURL(fullPath + path.sep).href;
}

// Explicitly configure the PDF.js worker.
// This prevents Turbopack from resolving it inside .next chunks.
const pdfWorkerPath = path.join(
  process.cwd(),
  "node_modules",
  "pdfjs-dist",
  "legacy",
  "build",
  "pdf.worker.mjs"
);

GlobalWorkerOptions.workerSrc =
  pathToFileURL(pdfWorkerPath).href;

// Load PDF from a Node.js Buffer.
export async function loadPdfDocument(buffer: Buffer) {
  const loadingTask = getDocument({
    data: new Uint8Array(buffer),

    cMapUrl: getPdfAssetUrl("cmaps"),
    cMapPacked: true,

    standardFontDataUrl: getPdfAssetUrl("standard_fonts"),

    wasmUrl: getPdfAssetUrl("wasm"),

    useSystemFonts: true,
  });

  return loadingTask.promise;
}

// Extract text page by page.
export async function extractPdfPages(
  buffer: Buffer
): Promise<{
  pages: ExtractedPage[];
  pageCount: number;
}> {
  const pdf = await loadPdfDocument(buffer);

  const pages: ExtractedPage[] = [];

  try {
    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {
      const page = await pdf.getPage(pageNumber);

      try {
        const content = await page.getTextContent();

        const text = content.items
          .map((item) => {
            return "str" in item ? item.str : "";
          })
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();

        pages.push({
          pageNumber,
          text,
        });
      } finally {
        page.cleanup();
      }
    }

    return {
      pages,
      pageCount: pdf.numPages,
    };
 } finally {
  await pdf.cleanup();
}

}
