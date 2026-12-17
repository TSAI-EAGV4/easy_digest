// Jump to source (SPEC §5): find a quoted passage in the live page, scroll to it
// and highlight it with the CSS Custom Highlight API (no DOM changes to the page).

import { normalizeForMatch } from '../shared/util';

const HIGHLIGHT = 'easydigest';
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'TEMPLATE', 'SVG', 'EASYDIGEST-ROOT']);
const MIN_RUN_WORDS = 5;

interface TextIndex {
  text: string; // normalised page text
  nodes: Text[]; // node for each char
  offsets: number[]; // offset within that node for each char
}

let cache: { at: number; index: TextIndex } | null = null;

/** Per-character version of normalizeForMatch (kept in sync with it; fast, no regex). */
export function normChar(c: string): string {
  switch (c) {
    case '‘':
    case '’':
    case '‚':
    case '′':
      return "'";
    case '“':
    case '”':
    case '„':
    case '″':
      return '"';
    case '–':
    case '—':
    case '−':
      return '-';
    case '…':
      return '...';
  }
  if (c.trim() === '') return ' ';
  return c.toLowerCase();
}

function isHidden(el: Element): boolean {
  const s = getComputedStyle(el);
  return s.display === 'none' || s.visibility === 'hidden';
}

/** Build a normalised copy of the page text with a map back to DOM positions. */
function buildIndex(root: Node = document.body): TextIndex {
  const nodes: Text[] = [];
  const offsets: number[] = [];
  let text = '';
  let lastSpace = true;
  const hiddenCache = new Map<Element, boolean>();

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      for (let el: Element | null = parent; el; el = el.parentElement) {
        if (SKIP_TAGS.has(el.tagName.toUpperCase())) return NodeFilter.FILTER_REJECT;
      }
      let hidden = hiddenCache.get(parent);
      if (hidden === undefined) {
        hidden = isHidden(parent);
        hiddenCache.set(parent, hidden);
      }
      return hidden ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    },
  });

  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    const raw = n.data;
    for (let i = 0; i < raw.length; i++) {
      const ch = normChar(raw[i]);
      for (const c of ch) {
        if (c === ' ') {
          if (lastSpace) continue;
          lastSpace = true;
        } else {
          lastSpace = false;
        }
        text += c;
        nodes.push(n);
        offsets.push(i);
      }
    }
    // Block boundaries between text nodes behave like whitespace.
    if (!lastSpace) {
      text += ' ';
      nodes.push(n);
      offsets.push(raw.length);
      lastSpace = true;
    }
  }
  return { text, nodes, offsets };
}

function getIndex(): TextIndex {
  // Rebuild at most every 2 s; pages can change (lazy loading, SPAs).
  const now = Date.now();
  if (!cache || now - cache.at > 2000) cache = { at: now, index: buildIndex() };
  return cache.index;
}

/** Find the quote, or failing that its longest run of ≥ 5 consecutive words. */
export function findQuote(index: TextIndex, quote: string): { start: number; end: number } | null {
  const q = normalizeForMatch(quote).replace(/^["'\s]+|["'\s.…]+$/g, '');
  if (!q) return null;
  const exact = index.text.indexOf(q);
  if (exact >= 0) return { start: exact, end: exact + q.length };

  const words = q.split(' ');
  for (let size = words.length - 1; size >= MIN_RUN_WORDS; size--) {
    for (let i = 0; i + size <= words.length; i++) {
      const run = words.slice(i, i + size).join(' ');
      const at = index.text.indexOf(run);
      if (at >= 0) return { start: at, end: at + run.length };
    }
  }
  return null;
}

function toRange(index: TextIndex, start: number, end: number): Range {
  const range = document.createRange();
  range.setStart(index.nodes[start], index.offsets[start]);
  const last = end - 1;
  const endNode = index.nodes[last];
  range.setEnd(endNode, Math.min(index.offsets[last] + 1, endNode.data.length));
  return range;
}

export function canLocate(quote: string): boolean {
  return !!findQuote(getIndex(), quote);
}

function ensureHighlightStyle() {
  if (document.getElementById('easydigest-highlight-style')) return;
  const style = document.createElement('style');
  style.id = 'easydigest-highlight-style';
  style.textContent = `::highlight(${HIGHLIGHT}) { background-color: rgba(255, 207, 92, 0.55); color: inherit; }`;
  (document.head ?? document.documentElement).appendChild(style);
}

export function jumpTo(quote: string): boolean {
  cache = null; // the page may have changed since the digest was made
  const index = getIndex();
  const hit = findQuote(index, quote);
  if (!hit) return false;
  const range = toRange(index, hit.start, hit.end);
  ensureHighlightStyle();
  if ('highlights' in CSS) {
    CSS.highlights.set(HIGHLIGHT, new Highlight(range));
  }
  const el = range.startContainer.parentElement;
  el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  return true;
}

export function clearHighlight() {
  if ('highlights' in CSS) CSS.highlights.delete(HIGHLIGHT);
}
