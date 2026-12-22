// Claude translator: neutral messages and tools ⇄ the Anthropic Messages API, using
// the official SDK with streaming.

import Anthropic from '@anthropic-ai/sdk';
import { jsonSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/json-schema';
import type { Msg, TurnRequest, TurnResult } from './types';

export const ANTHROPIC_API = 'https://api.anthropic.com';

// The key lives only in this service worker (never in the page), like the OpenAI key.
const client = (apiKey: string) => new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1 });

/** Neutral history → Messages API messages. Tool results go back as a user turn. */
function toMessages(messages: Msg[]): Anthropic.MessageParam[] {
  const out: Anthropic.MessageParam[] = [];
  for (const m of messages) {
    if (m.role === 'user') out.push({ role: 'user', content: m.content });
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
  // Effort "none" (the fast first view) turns thinking off; other efforts set its depth.
  const effort = opt.effort === 'none' ? 'low' : opt.effort;
  const output_config = {
    ...(effort ? { effort } : {}),
    ...(req.format && !tools.length ? { format: jsonSchemaOutputFormat(req.format.schema as any) } : {}),
  };
  const payload = {
    model: req.model,
    max_tokens: 32_000,
    system: req.system,
    messages: toMessages(req.messages),
    ...(opt.effort === 'none' ? { thinking: { type: 'disabled' as const } } : {}),
    ...(Object.keys(output_config).length ? { output_config } : {}),
    ...(tools.length
      ? { tools: tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.schema as Anthropic.Tool.InputSchema })) }
      : {}),
  };
  if (req.trace) Object.assign(req.trace, { endpoint: `POST ${ANTHROPIC_API}/v1/messages`, request: { ...payload, stream: true } });
  try {
    const stream = client(req.apiKey).messages.stream(payload, { signal: req.signal });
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
    return {
      kind: 'done',
      message: { role: 'assistant', text, calls, native: { provider: 'anthropic', items: msg.content } },
      usage: { input: u.input_tokens + cached + (u.cache_creation_input_tokens ?? 0), cached, output: u.output_tokens },
    };
  } catch (e) {
    if (e instanceof Anthropic.APIUserAbortError) return { kind: 'timeout' };
    if (e instanceof Anthropic.APIConnectionError) return { kind: 'network' };
    if (e instanceof Anthropic.APIError) {
      const body = e.error as { error?: { type?: string; message?: string } } | undefined;
      if (req.trace) req.trace.response = { status: e.status, ...body };
      return { kind: 'http', status: e.status ?? 0, code: body?.error?.type ?? '', message: body?.error?.message ?? e.message };
    }
    throw e;
  }
}
