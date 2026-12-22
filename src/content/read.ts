// Reads whatever is open in the tab: a PDF, a YouTube video, or any other page as text.

import { send } from '../shared/messages';
import type { PageInput } from '../shared/types';
import { countWords, truncateWords } from '../shared/util';
import { extractPage, MAX_WORDS } from './extract';
import type { PdfContent } from './pdf-reader';
import { readVideo, videoId } from './youtube';

export async function readPage(): Promise<PageInput> {
  if (document.contentType === 'application/pdf') return readPdf();
  const id = videoId(location.href);
  if (id) {
    const video = await readVideo(id).catch(() => null);
    if (video) return video;
  }
  return extractPage(document);
}

// ---------- PDF ----------

const MIN_WORDS_PER_PDF_PAGE = 5;

function pdfProblem(e: unknown): string {
  const name = (e as Error)?.name;
  if (name === 'PasswordException') return 'This PDF is protected by a password, so EasyDigest can’t read it.';
  if (name === 'InvalidPDFException') return 'This PDF file looks damaged, so EasyDigest can’t read it.';
  return 'EasyDigest couldn’t download or open this PDF. Reload the tab and try again.';
}

async function pdfBytes(): Promise<Uint8Array> {
  if (location.protocol === 'file:') {
    // Only the background worker may read local files.
    const r = await send({ type: 'readLocalPdf' });
    if (!r.ok) throw new Error(r.error.message);
    return Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0));
  }
  const res = await fetch(location.href, { credentials: 'include' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

async function readPdf(): Promise<PageInput> {
  const fileName = decodeURIComponent(location.pathname.split('/').pop() ?? '') || 'PDF';
  const siteName = location.hostname.replace(/^www\./, '');
  try {
    const [bytes] = await Promise.all([pdfBytes(), send({ type: 'loadPdfReader' })]);
    const read = (globalThis as any).easyDigestReadPdf as (b: Uint8Array, max: number) => Promise<PdfContent>;
    return pdfToPage(await read(bytes, MAX_WORDS), { url: location.href, fileName, siteName });
  } catch (e) {
    return {
      url: location.href,
      title: fileName,
      siteName,
      text: '',
      wordCount: 0,
      coveragePct: 100,
      source: { kind: 'pdf', label: 'PDF', parts: [], problem: pdfProblem(e) },
    };
  }
}

/** PDF pages → one text, remembering where each page starts. */
export function pdfToPage(pdf: PdfContent, at: { url: string; fileName: string; siteName: string }): PageInput {
  let text = '';
  const parts = pdf.pages.map((body, i) => {
    const start = text.length;
    text += `${body}\n\n`;
    return { label: `p. ${i + 1}`, start };
  });
  const capped = truncateWords(text, MAX_WORDS);
  const wordCount = countWords(capped.text);
  const scanned = wordCount < pdf.pages.length * MIN_WORDS_PER_PDF_PAGE;
  return {
    url: at.url,
    title: pdf.title || at.fileName,
    siteName: at.siteName,
    text: scanned ? '' : capped.text,
    wordCount: scanned ? 0 : wordCount,
    coveragePct: Math.max(1, Math.round((capped.pct * pdf.pages.length) / Math.max(1, pdf.pageCount))),
    source: {
      kind: 'pdf',
      label: `PDF, ${pdf.pageCount} page${pdf.pageCount === 1 ? '' : 's'}`,
      parts,
      ...(scanned ? { problem: 'This PDF has almost no text in it. It’s probably a scan, and EasyDigest can’t read pictures of pages yet.' } : {}),
    },
  };
}
