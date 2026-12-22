// Joins the printed lines of a PDF page back into paragraphs.

export interface PdfLine {
  text: string;
  /** Baseline position, measured from the bottom of the page. */
  y: number;
  /** Text height, used to tell a line break from a paragraph gap. */
  height: number;
}

export function linesToText(lines: PdfLine[]): string {
  const paragraphs: string[] = [];
  let prev: PdfLine | null = null;
  for (const line of lines) {
    const text = line.text.replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const gap = prev ? prev.y - line.y : 0;
    const size = prev ? Math.max(prev.height, line.height) : 0;
    // A new paragraph starts after a clear gap, in a new column (y goes up), or at a new text size.
    const same = prev && gap > -size && gap < size * 1.7 && Math.abs(prev.height - line.height) < size * 0.2;
    if (!same || !paragraphs.length) {
      paragraphs.push(text);
    } else {
      const last = paragraphs[paragraphs.length - 1];
      // "transduc-" + "tion" → "transduction"
      paragraphs[paragraphs.length - 1] =
        /[a-z]-$/.test(last) && /^[a-z]/.test(text) ? last.slice(0, -1) + text : `${last} ${text}`;
    }
    prev = line;
  }
  return paragraphs.join('\n');
}
