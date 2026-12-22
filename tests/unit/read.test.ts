import { describe, expect, it } from 'vitest';
import { runTool } from '../../src/background/tools';
import { linesToText } from '../../src/content/pdf-text';
import { pdfToPage } from '../../src/content/read';
import { parseDetails, videoId, videoToPage } from '../../src/content/youtube';
import { locatePart } from '../../src/shared/util';

const at = { url: 'https://x.org/a.pdf', fileName: 'a.pdf', siteName: 'x.org' };
const pageOne = 'The first page explains how a starter is fed every day with flour.';
const pageTwo = 'The second page explains how hot the oven must be for a good crust.';

describe('PDF', () => {
  it('joins lines into paragraphs and undoes hyphenation', () => {
    const line = (text: string, y: number, height = 10) => ({ text, y, height });
    expect(
      linesToText([line('Big Title', 700, 20), line('We study trans-', 660), line('duction  models', 648), line('in depth.', 636), line('Next paragraph.', 610), line('New column.', 700)]),
    ).toBe('Big Title\nWe study transduction models in depth.\nNext paragraph.\nNew column.');
  });

  it('keeps page numbers, falls back to the file name, and reports partial coverage', () => {
    const p = pdfToPage({ title: '', pageCount: 4, pages: [pageOne, pageTwo] }, at);
    expect(p).toMatchObject({ title: 'a.pdf', coveragePct: 50, source: { kind: 'pdf', label: 'PDF, 4 pages' } });
    expect(locatePart(p, 'how a starter is fed')).toBe('p. 1');
    expect(locatePart(p, 'The  second page “explains” how'.replace(/[“”]/g, ''))).toBe('p. 2');
    expect(locatePart(p, 'not in there')).toBeNull();
  });

  it('explains a scanned PDF', () => {
    const p = pdfToPage({ title: 'Scan', pageCount: 2, pages: ['', '3'] }, at);
    expect(p.wordCount).toBe(0);
    expect(p.source?.problem).toMatch(/scan/);
  });

  it('gives Ask page numbers, and says highlighting is not possible', async () => {
    const page = pdfToPage({ title: 'T', pageCount: 2, pages: [pageOne, pageTwo] }, at);
    const ctx = { page, links: [], exaKey: '', highlight: async () => true };
    const r: any = await runTool('search_page', { query: 'oven crust', max_results: 1 }, ctx);
    expect(r.data.matches[0].where).toBe('p. 2');
    expect(await runTool('highlight_on_page', { quote: pageTwo }, ctx)).toMatchObject({ ok: false, hint: expect.stringContaining('page number') });
  });
});

describe('YouTube', () => {
  it('recognises video pages only', () => {
    expect(videoId('https://www.youtube.com/watch?v=abc-1&t=3s')).toBe('abc-1');
    expect(videoId('https://www.youtube.com/shorts/xy_Z')).toBe('xy_Z');
    expect(videoId('https://www.youtube.com/results?search_query=a')).toBeNull();
    expect(videoId('https://example.com/watch?v=abc')).toBeNull();
  });

  it('reads the details embedded in the page', () => {
    const player = { videoDetails: { title: 'T', author: 'C', shortDescription: 'a };b' }, captions: { playerCaptionsTracklistRenderer: { captionTracks: [{}] } } };
    expect(parseDetails(`<script>var ytInitialPlayerResponse = ${JSON.stringify(player)};var meta = 1;</script>`)).toEqual({ title: 'T', channel: 'C', description: 'a };b', hasCaptions: true });
    expect(parseDetails('<html></html>')).toBeNull();
  });

  it('builds text with times, or says there is no transcript', () => {
    const d = { title: 'T', channel: 'C', description: 'About bread.', hasCaptions: true };
    const lines = Array.from({ length: 30 }, (_, i) => ({ time: `${i}:00`, text: `line number ${i} talks about some bread topic today` }));
    const p = videoToPage('https://www.youtube.com/watch?v=a', d, lines);
    expect(p.source).toMatchObject({ kind: 'video', label: 'Video transcript' });
    expect(locatePart(p, 'line number 0 talks')).toBe('0:00');
    expect(locatePart(p, 'line number 9 talks')).toBe('9:00');
    expect(videoToPage('u', d, []).source?.label).toMatch(/no transcript/);
  });
});
