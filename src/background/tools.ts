// The Ask agent's tools. Each has a clear name, a described JSON schema for its
// arguments, and returns JSON: {ok: true, data} or {ok: false, error, hint}, where
// the hint tells the model how to fix its call.
//
// Page tools work on the page the user is reading; web tools use the Exa search API
// (EXA_API_KEY in .env), so the extension never needs access to other websites.

import type { PageInput, PageLink } from '../shared/types';
import { locatePart, normalizeForMatch } from '../shared/util';
import type { ToolSpec } from './llm/types';

export type ToolOutput = { ok: true; data: unknown } | { ok: false; error: string; hint: string };

export interface ToolContext {
  page: PageInput;
  links: PageLink[];
  exaKey: string;
  /** Scroll the live page to a passage and highlight it; false if it isn't found. */
  highlight(quote: string): Promise<boolean>;
}

export interface Tool extends ToolSpec {
  run(args: any, ctx: ToolContext): Promise<ToolOutput>;
}

const EXA_API = 'https://api.exa.ai';
const EXA_TIMEOUT_MS = 25_000;

const bad = (error: string, hint: string): ToolOutput => ({ ok: false, error, hint });
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n).trimEnd() + '…' : s);

// ---------- search_page ----------

const STOP = new Set(
  'the a an and or of to in on for with is are was were be been it this that these those as at by from what which who how why does do did about into than then there their they them its can could would should will not'.split(' '),
);

/** The page split into passages of about a paragraph (long paragraphs cut at sentences). */
export function passages(text: string): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n+/)) {
    const p = para.replace(/^#+\s*/, '').trim();
    if (!p) continue;
    if (p.length <= 600) {
      out.push(p);
      continue;
    }
    let chunk = '';
    for (const sentence of p.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) ?? [p]) {
      if (chunk && chunk.length + sentence.length > 500) {
        out.push(chunk.trim());
        chunk = '';
      }
      chunk += sentence;
    }
    if (chunk.trim()) out.push(chunk.trim());
  }
  return out;
}

export function searchPage(text: string, query: string, max: number) {
  const q = normalizeForMatch(query);
  const terms = [...new Set(q.split(/[^a-z0-9]+/).filter((t) => t.length > 2 && !STOP.has(t)))];
  const all = passages(text);
  return all
    .map((p, i) => {
      const n = normalizeForMatch(p);
      let score = terms.filter((t) => n.includes(t)).length;
      if (q.length > 3 && n.includes(q)) score += 3;
      return { score, i, passage: p };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, max)
    .map((m) => ({ passage: clip(m.passage, 600), where: `about ${Math.round((m.i / Math.max(1, all.length)) * 100)}% into the page` }));
}

const search_page: Tool = {
  name: 'search_page',
  description:
    'Search the text of the web page the user is reading and return the passages that best match, exactly as written on the page. Use it to find what the page says before answering, and to get exact quotes.',
  schema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Words or a phrase to look for, e.g. "lactic acid bacteria ratio".' },
      max_results: { type: 'integer', minimum: 1, maximum: 8, description: 'How many passages to return (1-8). Use 3-5 normally.' },
    },
    required: ['query', 'max_results'],
    additionalProperties: false,
  },
  async run(args, ctx) {
    const query = String(args?.query ?? '').trim();
    if (!query) return bad('query is empty.', 'Pass the words to look for, e.g. {"query": "starter feeding", "max_results": 4}.');
    const max = Math.min(8, Math.max(1, Number(args?.max_results) || 4));
    const matches = searchPage(ctx.page.text, query, max);
    if (!matches.length) {
      return bad(`No passage on the page matches "${query}".`, 'Try fewer or different words (one or two key terms), or use web_search if the page does not cover it.');
    }
    // In a PDF or video, say which page or time each passage is at.
    const located = matches.map((m) => ({ ...m, where: locatePart(ctx.page, m.passage) ?? m.where }));
    return { ok: true, data: { page_title: ctx.page.title, matches: located } };
  },
};

// ---------- list_page_links ----------

const list_page_links: Tool = {
  name: 'list_page_links',
  description:
    "List links on the page the user is reading (link text and URL), optionally only those whose text or URL contains a filter word. Use it to find the page's own sources and references, then read one with read_url.",
  schema: {
    type: 'object',
    properties: {
      filter: { type: 'string', description: 'Only links whose text or URL contains this (case-insensitive). Use "" for all links.' },
    },
    required: ['filter'],
    additionalProperties: false,
  },
  async run(args, ctx) {
    if (!ctx.links.length) return bad('This page has no links.', 'Use web_search to find sources instead.');
    const f = String(args?.filter ?? '').trim().toLowerCase();
    const hits = f ? ctx.links.filter((l) => l.text.toLowerCase().includes(f) || l.url.toLowerCase().includes(f)) : ctx.links;
    if (!hits.length) {
      return bad(`No link text or URL contains "${f}".`, 'Try a shorter filter, or call with {"filter": ""} to see all links.');
    }
    return { ok: true, data: { total: hits.length, links: hits.slice(0, 25) } };
  },
};

// ---------- highlight_on_page ----------

const highlight_on_page: Tool = {
  name: 'highlight_on_page',
  description:
    'Scroll the page the user is reading to a passage and highlight it, so they can see the evidence. Use a quote copied exactly from search_page results (at least 5 words).',
  schema: {
    type: 'object',
    properties: {
      quote: { type: 'string', description: 'Text copied exactly from the page, at least 5 words.' },
    },
    required: ['quote'],
    additionalProperties: false,
  },
  async run(args, ctx) {
    if (ctx.page.source) {
      return bad(`Text in a ${ctx.page.source.kind} can't be highlighted.`, 'Give the page number or time from search_page ("where") in your answer instead.');
    }
    const quote = String(args?.quote ?? '').trim();
    if (quote.split(/\s+/).length < 5) return bad('The quote is too short to find reliably.', 'Pass at least 5 words copied exactly from a search_page result.');
    if (!(await ctx.highlight(quote))) {
      return bad('That quote was not found on the page.', 'Copy the passage exactly from a search_page result; do not paraphrase.');
    }
    return { ok: true, data: { highlighted: true } };
  },
};

// ---------- web tools (Exa) ----------

async function exa(path: string, body: object, key: string): Promise<{ ok: true; json: any } | { ok: false; out: ToolOutput }> {
  if (!key) {
    return { ok: false, out: bad('Web access is not set up (no EXA_API_KEY).', 'Answer from the page with search_page, and tell the user that web search is off.') };
  }
  let res: Response;
  try {
    res = await fetch(`${EXA_API}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(EXA_TIMEOUT_MS),
    });
  } catch (e) {
    const timeout = (e as Error).name === 'TimeoutError';
    return { ok: false, out: bad(timeout ? 'The search service took too long.' : "Couldn't reach the search service.", 'Try once more, or answer from the page with search_page.') };
  }
  if (res.status === 401 || res.status === 403) {
    return { ok: false, out: bad('The search service rejected the API key.', 'Answer from the page with search_page, and tell the user to check EXA_API_KEY.') };
  }
  if (res.status === 429) return { ok: false, out: bad('Too many searches in a short time.', 'Wait, or answer with what you already have.') };
  if (!res.ok) return { ok: false, out: bad(`The search service returned an error (${res.status}).`, 'Try a simpler query once, or answer with what you already have.') };
  return { ok: true, json: await res.json() };
}

const web_search: Tool = {
  name: 'web_search',
  description:
    'Search the internet for current information and other sources. Returns titles, URLs, publication dates and a text extract for each result. Write a specific query that includes the context from the page and the question.',
  schema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'A specific search query, e.g. "sourdough starter yeast to bacteria ratio study".' },
      num_results: { type: 'integer', minimum: 1, maximum: 8, description: 'How many results to return (1-8). Use 3-5 normally.' },
    },
    required: ['query', 'num_results'],
    additionalProperties: false,
  },
  async run(args, ctx) {
    const query = String(args?.query ?? '').trim();
    if (!query) return bad('query is empty.', 'Pass a search query, e.g. {"query": "...", "num_results": 4}.');
    const n = Math.min(8, Math.max(1, Number(args?.num_results) || 4));
    const r = await exa('/search', { query, numResults: n, type: 'auto', contents: { text: { maxCharacters: 900 } } }, ctx.exaKey);
    if (!r.ok) return r.out;
    const results = (r.json.results ?? []).map((x: any) => ({
      title: x.title ?? '',
      url: x.url,
      published: x.publishedDate ? String(x.publishedDate).slice(0, 10) : null,
      extract: clip(String(x.text ?? '').replace(/\s+/g, ' ').trim(), 900),
    }));
    if (!results.length) return bad(`No web results for "${query}".`, 'Try broader or different words.');
    return { ok: true, data: { query, results } };
  },
};

const read_url: Tool = {
  name: 'read_url',
  description:
    'Read the main text of one web page by URL (a web_search result or a link from list_page_links). Use it when a search extract is not enough to answer.',
  schema: {
    type: 'object',
    properties: {
      url: { type: 'string', description: 'The full http(s) URL to read.' },
    },
    required: ['url'],
    additionalProperties: false,
  },
  async run(args, ctx) {
    const url = String(args?.url ?? '').trim();
    if (!/^https?:\/\/\S+$/.test(url)) return bad(`"${url}" is not a full URL.`, 'Pass a URL starting with https://, taken from web_search or list_page_links.');
    const r = await exa('/contents', { urls: [url], text: { maxCharacters: 6000 } }, ctx.exaKey);
    if (!r.ok) return r.out;
    const status = r.json.statuses?.[0];
    const page = r.json.results?.[0];
    if (!page || status?.status === 'error') {
      const tag = status?.error?.tag ? ` (${status.error.tag})` : '';
      return bad(`Couldn't read that page${tag}.`, 'Try another result from web_search, or answer with what you have.');
    }
    const text = String(page.text ?? '').trim();
    return { ok: true, data: { title: page.title ?? '', url: page.url ?? url, text, truncated: text.length >= 6000 } };
  },
};

/** The agent's own tools (give_answer, which ends the loop, is added by the agent). */
export const TOOLS: Tool[] = [search_page, list_page_links, highlight_on_page, web_search, read_url];

/** Run one tool call; unknown tools and crashes become helpful errors too. */
export async function runTool(name: string, args: unknown, ctx: ToolContext): Promise<ToolOutput> {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) return bad(`There is no tool named "${name}".`, `Use one of: ${TOOLS.map((t) => t.name).join(', ')}, or give_answer.`);
  try {
    return await tool.run(args, ctx);
  } catch (e) {
    return bad(`${name} failed: ${String((e as Error)?.message ?? e)}`, 'Try a different call, or answer with what you have.');
  }
}
