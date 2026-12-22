// Turns the current page into plain text for the model (SPEC §8).

import { Readability } from '@mozilla/readability';
import type { PageInput, PageLink } from '../shared/types';
import { countWords, truncateWords } from '../shared/util';

export const MAX_WORDS = 60_000;
const MIN_READABILITY_WORDS = 150;
const BLOCKS = 'h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,figcaption,dt,dd,td,th';

/** Article HTML → text, with headings marked as "## " so the model sees structure. */
export function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const lines: string[] = [];
  for (const el of doc.body.querySelectorAll<HTMLElement>(BLOCKS)) {
    if (el.querySelector(BLOCKS)) continue; // keep leaf blocks only
    const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const tag = el.tagName;
    if (/^H[1-6]$/.test(tag)) lines.push(`\n## ${text}`);
    else if (tag === 'LI') lines.push(`- ${text}`);
    else if (tag === 'BLOCKQUOTE') lines.push(`> ${text}`);
    else lines.push(text);
  }
  const structured = lines.join('\n').trim();
  // Some sites put text straight into <div>s; fall back to all text if we lost a lot.
  const all = (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  return countWords(structured) >= countWords(all) * 0.6 ? structured : all;
}

/** Visible text of the live page, minus navigation chrome. */
export function visibleText(doc: Document = document): string {
  const body = doc.body;
  if (!body) return '';
  const skip = body.querySelectorAll<HTMLElement>('nav, header, footer, aside, [role="navigation"], [role="banner"], [role="contentinfo"]');
  const hidden: Array<[HTMLElement, string]> = [];
  skip.forEach((el) => {
    hidden.push([el, el.style.display]);
    el.style.display = 'none';
  });
  try {
    const text = body.innerText ?? body.textContent ?? '';
    return text.replace(/[ \t ]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  } finally {
    hidden.forEach(([el, d]) => (el.style.display = d));
  }
}

export function extractPage(doc: Document = document): PageInput {
  let title = doc.title;
  let text = '';

  try {
    const clone = doc.cloneNode(true) as Document;
    clone.querySelectorAll('easydigest-root').forEach((n) => n.remove());
    const article = new Readability(clone, { charThreshold: 300 }).parse();
    if (article?.content) {
      text = htmlToText(article.content);
      title = article.title || title;
    }
  } catch {
    // Readability can throw on unusual documents; fall back below.
  }

  if (countWords(text) < MIN_READABILITY_WORDS) {
    const vis = visibleText(doc);
    if (countWords(vis) > countWords(text)) text = vis;
  }

  // Prefer the site's own name over Readability's publisher (e.g. "Wikimedia Foundation, Inc.").
  const siteName =
    doc.querySelector<HTMLMetaElement>('meta[property="og:site_name"]')?.content?.trim() ||
    doc.querySelector<HTMLMetaElement>('meta[name="application-name"]')?.content?.trim() ||
    location.hostname.replace(/^www\./, '');

  const { text: capped, pct } = truncateWords(text, MAX_WORDS);
  return {
    url: location.href,
    title: (title || '').trim(),
    siteName,
    text: capped,
    wordCount: countWords(capped),
    coveragePct: pct,
  };
}

/** The page's links (http/https, with visible text), de-duplicated, for the Ask agent. */
export function extractLinks(doc: Document = document, max = 300): PageLink[] {
  const seen = new Set<string>();
  const links: PageLink[] = [];
  for (const a of Array.from(doc.querySelectorAll('a[href]'))) {
    if (a.closest('easydigest-root')) continue;
    // Read the attribute: an SVG link's .href is not a string.
    let url: string;
    try {
      url = new URL(a.getAttribute('href') ?? '', doc.baseURI).href.split('#')[0];
    } catch {
      continue;
    }
    const text = (a.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!/^https?:/.test(url) || !text || seen.has(url)) continue;
    seen.add(url);
    links.push({ text, url });
    if (links.length >= max) break;
  }
  return links;
}
