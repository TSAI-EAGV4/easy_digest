// A small MCP client (protocol version 2026-07-28) for EasyDigest's own server in server/.
// Every request is one HTTP POST with a JSON-RPC message and a token; there is no session.

import type { AnalyticsPreference, AnalyticsRequest, FeedbackCategory } from '../shared/messages';
import type { PerformancePreference, PerformanceRow } from '../shared/performance';
import type { Result } from '../shared/types';
import { fail } from './llm/harness';
import type { ToolSpec } from './llm/types';
import { bad, type ToolOutput } from './tools';

export const MCP_URL = `http://127.0.0.1:${__MCP_PORT__}/mcp`;

export interface HostedConnection {
  url: string;
  token: () => Promise<string>;
}

export type UsageKind = 'panel_open' | 'digest' | 'ask' | 'debate';
const VERSION = '2026-07-28';
const CONTROL_MS = 18_000;
const RESEARCH_MS = 60_000;

export interface AgentTool extends ToolSpec {
  readOnly: boolean;
}

export interface ResearchClient {
  tools: AgentTool[];
  call(name: string, args: unknown): Promise<ToolOutput>;
}

/** Not connected: why, and what the user can do about it. */
export interface NoServer {
  problem: string;
}

const NOT_RUNNING = 'The EasyDigest server is not running. Start it with "npm run server" in the EasyDigest folder, then ask again.';
const BAD_TOKEN = 'The EasyDigest server does not accept this extension\'s token. Run "npm run build", reload the extension on chrome://extensions, then ask again.';
const HOSTED_UNAVAILABLE = 'EasyDigest research is temporarily unavailable. Try again in a moment.';
const HOSTED_SIGN_IN = 'Sign in again to connect to EasyDigest research.';

class HttpError extends Error {
  constructor(readonly status: number) {
    super(`The server returned an error (${status}).`);
  }
}

let lastId = 0;

type RpcResponse = {
  result?: { content?: { type: string; text?: string }[]; isError?: boolean; structuredContent?: unknown };
  error?: { message: string };
};

async function rpc(connection: HostedConnection, name: string, args: unknown, timeoutMs: number): Promise<RpcResponse> {
  const token = await connection.token().catch(() => { throw new HttpError(401); });
  const result = await fetch(connection.url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${token}`,
      'mcp-protocol-version': VERSION,
      'mcp-method': 'tools/call',
      'mcp-name': name,
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: ++lastId,
      method: 'tools/call',
      params: {
        name,
        arguments: args,
        _meta: {
          'io.modelcontextprotocol/protocolVersion': VERSION,
          'io.modelcontextprotocol/clientInfo': { name: 'easydigest', version: '1.0.0' },
          'io.modelcontextprotocol/clientCapabilities': {},
        },
      },
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!result.ok) throw new HttpError(result.status);
  return result.json();
}

const RESEARCH_TOOLS: AgentTool[] = [
  {
    name: 'web_search',
    description: 'Search the web for current information and other sources. Returns titles, URLs, dates and extracts.',
    schema: {
      type: 'object',
      properties: {
        query: { type: 'string', minLength: 2, maxLength: 400 },
        num_results: { type: 'integer', minimum: 1, maximum: 8, description: 'Use three to five normally.' },
      },
      required: ['query', 'num_results'],
      additionalProperties: false,
    },
    strict: true,
    readOnly: true,
  },
  {
    name: 'read_url',
    description: 'Read the main text at a public HTTP or HTTPS source URL.',
    schema: {
      type: 'object',
      properties: { url: { type: 'string', maxLength: 2000 } },
      required: ['url'],
      additionalProperties: false,
    },
    strict: true,
    readOnly: true,
  },
];

type ResearchArgs = { query: string; num_results: number } | { url: string };

/** Normalize the arguments once so cache lookups and live requests match. */
export function researchArgs(name: string, raw: unknown): ResearchArgs | null {
  const args = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  if (name === 'web_search' && typeof args.query === 'string' && args.query.trim().length >= 2 && args.query.length <= 400) {
    const n = typeof args.num_results === 'number' && Number.isInteger(args.num_results) ? args.num_results : 4;
    return { query: args.query.trim(), num_results: Math.min(8, Math.max(1, n)) };
  }
  if (name === 'read_url' && typeof args.url === 'string' && args.url.length <= 2000 && URL.canParse(args.url)) {
    const url = new URL(args.url);
    if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.username || url.password) return null;
    url.hash = '';
    return { url: url.href };
  }
  return null;
}

/** The extension can send only research arguments to its MCP server. */
export function researchClient(localToken: string, hosted?: HostedConnection): ResearchClient {
  const connection = hosted ?? { url: MCP_URL, token: async () => localToken };
  const badToken = hosted ? HOSTED_SIGN_IN : BAD_TOKEN;
  const notRunning = hosted ? HOSTED_UNAVAILABLE : NOT_RUNNING;
  return {
    tools: RESEARCH_TOOLS,
    async call(name, raw) {
      const payload = hosted && name === 'research_usage' ? {} : researchArgs(name, raw);
      if (!payload) {
        if (name === 'read_url') return bad('Use a public web address.', 'Choose a public source from web search.');
        return bad('This research request is unavailable or has invalid arguments.', 'Use only the listed web tools with their required arguments.');
      }
      return callTool(connection, name, payload, RESEARCH_MS, notRunning, badToken);
    },
  };
}

/** Counts one use without sending page, chat, or model data. No automatic retry. */
export async function recordHostedUsage(connection: HostedConnection, kind: UsageKind): Promise<void> {
  await rpc(connection, 'record_usage', { kind }, CONTROL_MS);
}

export async function hostedAnalyticsPreference(
  connection: HostedConnection,
  preference: AnalyticsRequest,
): Promise<Result<AnalyticsPreference>> {
  const writing = preference.type === 'setAnalytics';
  const name = writing ? 'set_analytics' : 'analytics_status';
  const args = writing ? { enabled: preference.enabled } : {};
  const unavailable = 'Google Analytics preferences are temporarily unavailable. Try again in a moment.';
  const out = await callTool(connection, name, args, CONTROL_MS, unavailable, HOSTED_SIGN_IN);
  if (!out.ok || !out.data || typeof out.data !== 'object') return fail('server', unavailable);
  const data = out.data as Record<string, unknown>;
  if (typeof data.enabled !== 'boolean' || typeof data.available !== 'boolean') return fail('server', unavailable);
  const status: AnalyticsPreference = { enabled: data.enabled, available: data.available };
  if (typeof data.consentRequired === 'boolean') status.consentRequired = data.consentRequired;
  return { ok: true, data: status };
}

export async function hostedPerformancePreference(
  connection: HostedConnection,
  enabled?: boolean,
): Promise<Result<PerformancePreference>> {
  const name = enabled === undefined ? 'performance_status' : 'set_performance';
  const unavailable = 'Couldn’t reach performance settings. Try again.';
  const result = await callTool(connection, name, enabled === undefined ? {} : { enabled }, CONTROL_MS, unavailable, HOSTED_SIGN_IN);
  if (!result.ok || !result.data || typeof result.data !== 'object' || !('enabled' in result.data)
    || typeof result.data.enabled !== 'boolean') return fail('server', unavailable);
  const consentRequired = 'consentRequired' in result.data && result.data.consentRequired === true;
  return { ok: true, data: { enabled: result.data.enabled, available: true, consentRequired } };
}

export async function recordHostedPerformance(connection: HostedConnection, batch_id: string, rows: PerformanceRow[]) {
  const result = await callTool(connection, 'record_performance', { batch_id, rows }, CONTROL_MS, HOSTED_UNAVAILABLE, HOSTED_SIGN_IN);
  return result.ok && !!result.data && typeof result.data === 'object'
    && 'recorded' in result.data && result.data.recorded === true;
}

export async function submitHostedFeedback(
  connection: HostedConnection,
  submissionId: string,
  message: string,
  version: string,
  category?: FeedbackCategory,
): Promise<Result<{ saved: true }>> {
  const unavailable = 'Couldn’t submit feedback. Try again in a moment.';
  const result = await callTool(
    connection, 'submit_feedback',
    { submission_id: submissionId, message, extension_version: version, ...(category ? { category } : {}) },
    CONTROL_MS, unavailable, HOSTED_SIGN_IN,
  );
  if (!result.ok || !result.data || typeof result.data !== 'object' || !('status' in result.data)) {
    return fail('server', unavailable);
  }
  if (result.data.status === 'saved') return { ok: true, data: { saved: true } };
  if (result.data.status === 'rate_limit') return fail('rate_limit', 'You’ve reached today’s feedback limit. Try again tomorrow.');
  return fail('server', unavailable);
}

async function callTool(
  connection: HostedConnection,
  name: string,
  args: unknown,
  timeoutMs: number,
  unavailable: string,
  badToken: string,
): Promise<ToolOutput> {
  let reply: RpcResponse;
  try {
    reply = await rpc(connection, name, args, timeoutMs);
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) return bad(badToken, 'Tell the user before trying again.');
    return bad(unavailable, 'Answer with what you have and explain that web research did not respond.');
  }
  const { result, error } = reply;
  if (!result) return bad(error?.message ?? 'The server sent no result.', 'Try another available tool or answer with what you have.');
  const text = (result.content ?? []).filter((item) => item.type === 'text' && item.text).map((item) => item.text).join('\n');
  if (result.isError) return bad(text || `${name} failed.`, 'Follow the advice in the error.');
  return { ok: true, data: text ? parse(text) : result.structuredContent };
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
