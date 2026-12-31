// Small pure helpers, unit-tested in tests/unit.

import type { PageInput } from './types';

const TRACKING_PARAM = /^(utm_|fbclid$|gclid$|mc_cid$|mc_eid$|ref$|ref_src$|igshid$|si$)/i;

/** Normalise a URL for caching: drop #hash and tracking params, sort the rest. */
export function normalizeUrl(raw: string): string {
  try {
    const u = new URL(raw);
    u.hash = '';
    const kept = [...u.searchParams.entries()]
      .filter(([k]) => !TRACKING_PARAM.test(k))
      .sort(([a], [b]) => a.localeCompare(b));
    u.search = '';
    for (const [k, v] of kept) u.searchParams.append(k, v);
    if (u.pathname.length > 1 && u.pathname.endsWith('/')) u.pathname = u.pathname.slice(0, -1);
    return u.toString();
  } catch {
    return raw;
  }
}

export function askQuestionKey(question: string): string {
  return question.trim().replace(/\s+/gu, ' ').toLowerCase();
}

/** FNV-1a 32-bit hash as hex. Fast and good enough for cache keys. */
export function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function countWords(text: string): number {
  const m = text.trim().match(/\S+/g);
  return m ? m.length : 0;
}

export const WORDS_PER_MINUTE = 230;

/** "~20 s read", "~2 min read". */
export function readingTime(words: number): string {
  const seconds = (words / WORDS_PER_MINUTE) * 60;
  if (seconds < 55) return `~${Math.max(5, Math.round(seconds / 5) * 5)} s read`;
  return `~${Math.max(1, Math.round(seconds / 60))} min read`;
}

/** Truncate text to a word budget. Returns the text and the percent kept. */
export function truncateWords(text: string, maxWords: number): { text: string; pct: number } {
  const total = countWords(text);
  if (total <= maxWords) return { text, pct: 100 };
  let seen = 0;
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  let end = text.length;
  while ((m = re.exec(text))) {
    seen++;
    if (seen === maxWords) {
      end = m.index + m[0].length;
      break;
    }
  }
  return { text: text.slice(0, end), pct: Math.max(1, Math.round((maxWords / total) * 100)) };
}

export function clampLevel(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/** Map typographic characters to plain ones and collapse whitespace; used for quote matching. */
export function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[–—−]/g, '-')
    .replace(/…/g, '...')
    .replace(/[\s ]+/g, ' ')
    .trim();
}

/** The PDF page ("p. 7") or video time ("4:05") a passage comes from, if it can be found. */
export function locatePart(page: PageInput, quote: string): string | null {
  // Spaces are ignored: PDFs often space words differently from how a model copies them.
  const squash = (s: string) => normalizeForMatch(s).replace(/\s/g, '');
  const q = squash(quote).slice(0, 60);
  if (!q) return null;
  const parts = page.source?.parts ?? [];
  let text = '';
  const starts = parts.map((p, i) => {
    const start = text.length;
    text += squash(page.text.slice(p.start, parts[i + 1]?.start));
    return start;
  });
  const at = text.indexOf(q);
  if (at < 0) return null;
  return parts[starts.findLastIndex((s) => s <= at)].label;
}
