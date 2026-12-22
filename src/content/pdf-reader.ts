// Bundled on its own (pdf-reader.js) and injected only when the open page is a PDF,
// because pdf.js is large. Leaves one function on the content script's global.

import { getDocument, VerbosityLevel } from 'pdfjs-dist/legacy/build/pdf.mjs';
import * as pdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import { linesToText, type PdfLine } from './pdf-text';

// A content script can't start pdf.js's worker file, so pdf.js runs in this thread.
(globalThis as any).pdfjsWorker = pdfWorker;

export interface PdfContent {
  title: string;
  /** Total pages in the file. */
  pageCount: number;
  /** Text of each page read (fewer than pageCount when the word limit is reached). */
  pages: string[];
}

export async function readPdfBytes(data: Uint8Array, maxWords: number): Promise<PdfContent> {
  const task = getDocument({ data, verbosity: VerbosityLevel.ERRORS });
  try {
    const doc = await task.promise;
    const info = (await doc.getMetadata().catch(() => null))?.info as { Title?: string } | undefined;
    const pages: string[] = [];
    let words = 0;
    for (let n = 1; n <= doc.numPages && words < maxWords; n++) {
      const page = await doc.getPage(n);
      const lines: PdfLine[] = [];
      let text = '';
      let y = 0;
      let height = 0;
      for (const item of (await page.getTextContent()).items) {
        if (!('str' in item)) continue;
        // Skip rotated text, such as arXiv's stamp in the margin.
        if (Math.abs(item.transform[1]) > Math.abs(item.transform[0])) continue;
        if (item.str.trim() && !text.trim()) {
          y = item.transform[5];
          height = item.height;
        }
        text += item.str;
        if (item.hasEOL) {
          lines.push({ text, y, height });
          text = '';
        }
      }
      if (text.trim()) lines.push({ text, y, height });
      page.cleanup();
      const body = linesToText(lines);
      pages.push(body);
      words += body.split(/\s+/).length;
    }
    return { title: info?.Title?.trim() ?? '', pageCount: doc.numPages, pages };
  } finally {
    await task.destroy();
  }
}

(globalThis as any).easyDigestReadPdf = readPdfBytes;
