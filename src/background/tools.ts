// The agent's tools for the page the user is reading, in both tabs. Ask also gets the web tools in
// web.ts, Debate the MCP server's (mcp.ts). Each has a clear name, a described JSON schema for its
// arguments, and returns JSON: {ok: true, data} or {ok: false, error, hint}, where the
// hint tells the model how to fix its call.

import type { PageInput, PageLink } from '../shared/types';
import { locatePart, normalizeForMatch } from '../shared/util';
import type { ToolSpec } from './llm/types';

export type ToolOutput = { ok: true; data: unknown } | { ok: false; error: string; hint: string };

export interface ToolContext {
  page: PageInput;
  links: PageLink[];
  exaKey: string;
}

export interface Tool extends ToolSpec {
  run(args: any, ctx: ToolContext): Promise<ToolOutput>;
}

export const bad = (error: string, hint: string): ToolOutput => ({ ok: false, error, hint });
export const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n).trimEnd() + '…' : s);

// ---------- read_page ----------

const READ_CHARS = 15_000;

const read_page: Tool = {
  name: 'read_page',
  description: `Read the text of the web page the user is reading, from the start (at most ${READ_CHARS.toLocaleString('en-US')} characters). Use it to understand the page as a whole, such as its main arguments. For one detail, search_page is faster.`,
  schema: { type: 'object', properties: {}, required: [], additionalProperties: false },
  async run(_args, { page }) {
    if (!page.text.trim()) return bad('The page has no readable text.', 'Tell the user, or use web_search if you have it.');
    return { ok: true, data: { page_title: page.title, text: page.text.slice(0, READ_CHARS), truncated: page.text.length > READ_CHARS } };
  },
};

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
    .map((m) => ({
      passage: clip(m.passage, 600),
      // A heading or one-liner says little by itself: add the text under it.
      ...(m.passage.length < 100 && all[m.i + 1] ? { followed_by: clip(all.slice(m.i + 1, m.i + 5).join('\n'), 800) } : {}),
      where: `about ${Math.round((m.i / Math.max(1, all.length)) * 100)}% into the page`,
    }));
}

const search_page: Tool = {
  name: 'search_page',
  description:
    'Search the text of the web page the user is reading and return the passages that best match, exactly as written on the page. A heading or short line comes with the text after it (followed_by). Use it to find what the page says before answering, and to get exact quotes.',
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
      return bad(`No passage on the page matches "${query}".`, 'Try fewer or different words (one or two key terms), or use web_search (if you have it) when the page does not cover it.');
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
    if (!ctx.links.length) return bad('This page has no links.', 'Use web_search, if you have it, to find sources instead.');
    const f = String(args?.filter ?? '').trim().toLowerCase();
    const hits = f ? ctx.links.filter((l) => l.text.toLowerCase().includes(f) || l.url.toLowerCase().includes(f)) : ctx.links;
    if (!hits.length) {
      return bad(`No link text or URL contains "${f}".`, 'Try a shorter filter, or call with {"filter": ""} to see all links.');
    }
    return { ok: true, data: { total: hits.length, links: hits.slice(0, 25) } };
  },
};

/** give_answer, which ends the loop, is added by the agent. */
export const PAGE_TOOLS: Tool[] = [read_page, search_page, list_page_links];

/** Run one of the extension's tools; unknown tools and crashes become helpful errors too. */
export async function runTool(name: string, args: unknown, ctx: ToolContext, tools = PAGE_TOOLS): Promise<ToolOutput> {
  const tool = tools.find((t) => t.name === name);
  if (!tool) return bad(`There is no tool named "${name}".`, 'Use one of the tools you were given, or give_answer.');
  try {
    return await tool.run(args, ctx);
  } catch (e) {
    return bad(`${name} failed: ${String((e as Error)?.message ?? e)}`, 'Try a different call, or answer with what you have.');
  }
}
