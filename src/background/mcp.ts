// A small MCP client (protocol version 2026-07-28) for EasyDigest's own server in server/.
// Every request is one HTTP POST with a JSON-RPC message and a token; there is no session.

import type { LibraryAccess, Result } from '../shared/types';
import { fail } from './llm/harness';
import type { ToolSpec } from './llm/types';
import type { ToolOutput } from './tools';

export const MCP_URL = `http://127.0.0.1:${__MCP_PORT__}/mcp`;
/** For this client only: the model never sees it. */
const PREVIEW = 'preview_change';
const VERSION = '2026-07-28';
const LIST_MS = 5_000;
/** Longer than the server's own limit for a web request. */
const CALL_MS = 60_000;

export interface ServerTool extends ToolSpec {
  /** The server says it changes nothing. Any other tool needs the user's approval. */
  readOnly: boolean;
}

export interface Server {
  tools: ServerTool[];
  call(name: string, args: unknown): Promise<ToolOutput>;
  /** Checks a change completely without making it. The data is `{before}`: the debate as it is now. */
  preview(name: string, args: unknown): Promise<ToolOutput>;
  /** The Prefab screen of one debate, or of all of them, as an HTML page. */
  screen(id: string | null, theme: 'light' | 'dark'): Promise<Result<string>>;
}

/** Not connected: why, and what the user can do about it. */
export interface NoServer {
  problem: string;
}

const NOT_RUNNING = 'The EasyDigest server is not running. Start it with "npm run server" in the EasyDigest folder, then ask again.';
const BAD_TOKEN = 'The EasyDigest server does not accept this extension\'s token. Run "npm run build", reload the extension on chrome://extensions, then ask again.';
const TURNED_OFF = 'The EasyDigest server is turned off in the settings (Library access).';

class HttpError extends Error {
  constructor(readonly status: number) {
    super(`The server returned an error (${status}).`);
  }
}

let lastId = 0;

/** One JSON-RPC request. Throws if there is no usable reply. */
async function rpc(token: string, method: string, params: Record<string, unknown>, timeoutMs: number): Promise<{ result?: any; error?: { message: string } }> {
  const res = await fetch(MCP_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${token}`,
      'mcp-protocol-version': VERSION,
      'mcp-method': method,
      ...(params.name ? { 'mcp-name': encodeURIComponent(String(params.name)) } : {}),
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: ++lastId,
      method,
      params: {
        ...params,
        _meta: {
          'io.modelcontextprotocol/protocolVersion': VERSION,
          'io.modelcontextprotocol/clientInfo': { name: 'easydigest', version: '1.0.0' },
          'io.modelcontextprotocol/clientCapabilities': {},
        },
      },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new HttpError(res.status);
  return res.json();
}

/** Asks the server for its tools. Never throws: without a server, Ask still works on the page. */
export async function connect(access: LibraryAccess, tokens: { full: string; read: string }): Promise<Server | NoServer> {
  if (access === 'off') return { problem: TURNED_OFF };
  const token = tokens[access];
  let tools: ServerTool[];
  try {
    const { result } = await rpc(token, 'tools/list', {}, LIST_MS);
    tools = result.tools.map((t: any) => ({
      name: t.name,
      description: t.description ?? '',
      schema: t.inputSchema,
      strict: Object.keys(t.inputSchema.properties ?? {}).every((p) => t.inputSchema.required?.includes(p)),
      readOnly: t.annotations?.readOnlyHint === true,
    }));
  } catch (e) {
    return { problem: e instanceof HttpError && e.status === 401 ? BAD_TOKEN : NOT_RUNNING };
  }
  return {
    tools: tools.filter((t) => t.name !== PREVIEW),
    call: async (name, args) => (await call(token, tools.find((t) => t.name === name)!, args)).out,
    preview: async (tool, args) => (await call(token, { name: PREVIEW, description: '', schema: {}, readOnly: true }, { tool, arguments: args })).out,
    screen: async (id, theme) => {
      // Asking again each time keeps old chats working: the page's address changes when the server restarts.
      const { out, page } = await call(token, { name: 'show_debate', description: '', schema: {}, readOnly: true }, id ? { debate_id: id } : {});
      if (!out.ok) return fail('server', id && out.error.includes('no debate') ? 'This debate was deleted.' : out.error);
      try {
        if (!page) return fail('server', 'The EasyDigest server sent no screen.');
        const res = await fetch(`${page}&theme=${theme}`, { signal: AbortSignal.timeout(CALL_MS) });
        if (res.ok) return { ok: true, data: await res.text() };
      } catch {
        // same advice
      }
      return fail('server', NOT_RUNNING);
    },
  };
}

async function call(token: string, tool: ServerTool, args: unknown): Promise<{ out: ToolOutput; /** The address of the Prefab screen. */ page?: string }> {
  const bad = (error: string, hint: string) => ({ out: { ok: false as const, error, hint } });
  let reply;
  try {
    reply = await rpc(token, 'tools/call', { name: tool.name, arguments: args }, CALL_MS);
  } catch (e) {
    if (e instanceof HttpError && e.status === 401) return bad(BAD_TOKEN, 'Do not try again. Tell the user.');
    // A change may have been made before the connection broke, so it is never simply repeated.
    return tool.readOnly
      ? bad('The EasyDigest server is not answering.', 'Answer with what you have, and tell the user to start it with "npm run server".')
      : bad('The EasyDigest server did not confirm the change, so it may or may not have been made.', 'Do not repeat it. Check with list_debates, or tell the user to check.');
  }
  const { result, error } = reply;
  if (!result) return bad(error?.message ?? 'The server sent no result.', 'Try a different call, or answer with what you have.');
  const text = (result.content ?? []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('\n');
  if (result.isError) return bad(text || `${tool.name} failed.`, 'Follow the advice in the error.');
  const page = result._meta?.['easydigest/open'];
  return { out: { ok: true, data: parse(text) }, ...(isOwnPage(page) ? { page } : {}) };
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Only the server's own pages are ever shown. */
function isOwnPage(url: unknown): url is string {
  return typeof url === 'string' && URL.canParse(url) && new URL(url).origin === new URL(MCP_URL).origin;
}
