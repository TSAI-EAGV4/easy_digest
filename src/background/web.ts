// Ask's two web tools. The extension calls the Exa search API itself (EXA_API_KEY in .env), so Ask
// needs no server and no access to other websites. Debate has the same tools on the MCP server,
// which also checks every quote against the pages it read.

import { bad, clip, type Tool, type ToolOutput } from './tools';

const EXA_API = 'https://api.exa.ai';
const EXA_TIMEOUT_MS = 25_000;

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

export const WEB_TOOLS: Tool[] = [web_search, read_url];
