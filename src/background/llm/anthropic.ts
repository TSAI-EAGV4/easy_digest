// Claude translator: neutral messages and tools ⇄ the Anthropic Messages API, using
// the official SDK with streaming.

import Anthropic from '@anthropic-ai/sdk';
import type { MessageStream } from '@anthropic-ai/sdk/lib/MessageStream';
import { jsonSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/json-schema';
import { transformJSONSchema } from '@anthropic-ai/sdk/lib/transform-json-schema';
import { toolNames, unsent, type Msg, type TurnRequest, type TurnResult } from './types';

export const ANTHROPIC_API = 'https://api.anthropic.com';
const THREADS_BETA = 'message-threads-2026-08-12';
/** Caches the prompt up to this point for 5 minutes, renewed at each use. Claude caches nothing by itself. */
const CACHE = { type: 'ephemeral' as const };

// The key lives only in this service worker (never in the page), like the OpenAI key.
const client = (apiKey: string) => new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1 });

/** Neutral history → Messages API messages. Tool results go back as a user turn. */
function toMessages(messages: Msg[]): Anthropic.MessageParam[] {
  const out: Anthropic.MessageParam[] = [];
  for (const m of messages) {
    if (m.role === 'user' && m.shared) {
      out.push({ role: 'user', content: [{ type: 'text', text: m.shared, cache_control: CACHE }, { type: 'text', text: m.content }] });
    } else if (m.role === 'user') out.push({ role: 'user', content: m.content });
    else if (m.role === 'tool') {
      out.push({
        role: 'user',
        content: m.results.map((r) => ({ type: 'tool_result' as const, tool_use_id: r.callId, content: r.output, is_error: r.isError })),
      });
    } else if (m.native?.provider === 'anthropic') {
      out.push({ role: 'assistant', content: m.native.items as Anthropic.ContentBlockParam[] });
    } else {
      const content: Anthropic.ContentBlockParam[] = [];
      if (m.text) content.push({ type: 'text', text: m.text });
      for (const c of m.calls) content.push({ type: 'tool_use', id: c.id, name: c.name, input: c.args });
      out.push({ role: 'assistant', content });
    }
  }
  return out;
}

export async function anthropicTurn(req: TurnRequest): Promise<TurnResult> {
  const { opt } = req;
  const tools = req.tools ?? [];
  const { previousId, messages } = unsent(req, 'anthropic');
  // Effort "none" (the fast first view) turns thinking off; other efforts set its depth.
  const effort = opt.effort === 'none' ? 'low' : opt.effort;
  const output_config = {
    ...(effort ? { effort } : {}),
    ...(req.format && !tools.length ? { format: jsonSchemaOutputFormat(req.format.schema as any) } : {}),
  };
  const payload = {
    model: req.model,
    max_tokens: 32_000,
    // A kept thread includes the system prompt and the tools: sending them again is an error.
    // The agent caches two parts: system prompt + tools (the same in every chat), and the conversation so far.
    ...(previousId ? {} : { system: tools.length ? [{ type: 'text' as const, text: req.system, cache_control: CACHE }] : req.system }),
    ...(tools.length ? { cache_control: CACHE } : {}),
    messages: toMessages(messages),
    ...(req.keep ? { thread: previousId ? { type: 'continue' as const, previous_message_id: previousId } : { type: 'create' as const } } : {}),
    ...(opt.effort === 'none' ? { thinking: { type: 'disabled' as const } } : {}),
    ...(Object.keys(output_config).length ? { output_config } : {}),
    ...(tools.length && !previousId
      ? // strict: calls always have the right shape. Limits it can't enforce (lengths, counts) move into the descriptions.
        { tools: tools.map((t) => {
            const strict = t.strict ?? true;
            return { name: t.name, description: t.description, strict, input_schema: (strict ? transformJSONSchema(t.schema as any) : t.schema) as Anthropic.Tool.InputSchema };
          }),
        }
      : {}),
  };
  if (req.trace) Object.assign(req.trace, { endpoint: `POST ${ANTHROPIC_API}/v1/messages${req.keep ? ` (beta: ${THREADS_BETA})` : ''}`, request: { ...payload, stream: true } });
  try {
    const api = client(req.apiKey);
    const options = { signal: req.signal };
    // Both streams have the same events; only the beta one knows about threads.
    const stream: MessageStream = req.keep
      ? (api.beta.messages.stream({ ...payload, betas: [THREADS_BETA] } as Parameters<typeof api.beta.messages.stream>[0], options) as unknown as MessageStream)
      : api.messages.stream(payload as Parameters<typeof api.messages.stream>[0], options);
    stream.on('connect', () => req.onStart?.());
    stream.on('text', (_delta, snapshot) => req.onText?.(snapshot));
    const msg = await stream.finalMessage();
    if (req.trace) req.trace.response = msg;

    if (msg.stop_reason === 'max_tokens') return { kind: 'incomplete' };
    if (msg.stop_reason === 'refusal') return { kind: 'refused' };
    let text = '';
    const calls = [];
    for (const b of msg.content) {
      if (b.type === 'text') text += b.text;
      else if (b.type === 'tool_use') calls.push({ id: b.id, name: b.name, args: b.input ?? {} });
    }
    if (!text && !calls.length) return { kind: 'network' };
    const u = msg.usage;
    const cached = u.cache_read_input_tokens ?? 0;
    const written = u.cache_creation_input_tokens ?? 0;
    return {
      kind: 'done',
      message: { role: 'assistant', text, calls, native: { provider: 'anthropic', items: msg.content, id: msg.id, effort: opt.effort, tools: toolNames(tools) } },
      usage: { input: u.input_tokens + cached + written, cached, written, output: u.output_tokens },
    };
  } catch (e) {
    if (e instanceof Anthropic.APIUserAbortError) return { kind: 'timeout' };
    if (e instanceof Anthropic.APIConnectionError) return { kind: 'network' };
    if (e instanceof Anthropic.APIError) {
      const body = e.error as { error?: { type?: string; message?: string; details?: { error_code?: string } } } | undefined;
      if (req.trace) req.trace.response = { status: e.status, ...body };
      // thread_not_found (expired), thread_already_continued, thread_fingerprint_mismatch…
      if (body?.error?.details?.error_code?.startsWith('thread_')) return { kind: 'lost', message: body.error.message ?? '' };
      return { kind: 'http', status: e.status ?? 0, code: body?.error?.type ?? '', message: body?.error?.message ?? e.message };
    }
    throw e;
  }
}
