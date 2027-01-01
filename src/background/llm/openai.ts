// OpenAI translator: neutral messages and tools ⇄ the Responses API, streamed.
//
// Requests are streamed. An MV3 service worker is shut down if a fetch() response
// takes more than 30 s to arrive, and a reasoning model can think for longer than
// that on a long page. With streaming, response headers arrive immediately and
// events keep flowing, so the worker stays alive until the reply is complete.

import { unsent, type Msg, type TurnRequest, type TurnResult, type Usage } from './types';

export const OPENAI_API = 'https://api.openai.com/v1';

/** Text with a cache mark: OpenAI reuses a prompt only up to a mark or the end of an earlier request. */
const cachedText = (text: string) => ({ type: 'input_text', text, prompt_cache_breakpoint: { mode: 'explicit' } });

/** Neutral history → Responses API input items. */
function toInput(messages: Msg[]): unknown[] {
  const input: unknown[] = [];
  for (const m of messages) {
    if (m.role === 'user' && m.shared) {
      input.push({
        role: 'user',
        content: [
          cachedText(m.shared),
          { type: 'input_text', text: m.content },
        ],
      });
    } else if (m.role === 'user') input.push({ role: 'user', content: m.content });
    else if (m.role === 'tool') {
      for (const r of m.results) input.push({ type: 'function_call_output', call_id: r.callId, output: r.output });
    } else if (m.native?.provider === 'openai') {
      input.push(...m.native.items);
    } else {
      if (m.text) input.push({ role: 'assistant', content: m.text });
      for (const c of m.calls) {
        input.push({ type: 'function_call', call_id: c.id, name: c.name, arguments: JSON.stringify(c.args) });
      }
    }
  }
  return input;
}

function parseArgs(text: string): any {
  try {
    return JSON.parse(text || '{}');
  } catch {
    return {};
  }
}

function usageOf(u: any): Usage {
  return {
    input: u?.input_tokens ?? 0,
    cached: u?.input_tokens_details?.cached_tokens ?? 0,
    written: u?.input_tokens_details?.cache_write_tokens ?? 0,
    output: u?.output_tokens ?? 0,
  };
}

/** A completed response → one neutral assistant message. */
function toMessage(response: any, streamed: string): TurnResult {
  const items: any[] = response?.output ?? [];
  let text = '';
  const calls = [];
  for (const item of items) {
    if (item.type === 'message') {
      for (const c of item.content ?? []) {
        if (c.type === 'output_text') text += c.text ?? '';
        if (c.type === 'refusal') return { kind: 'refused' };
      }
    } else if (item.type === 'function_call') {
      calls.push({ id: item.call_id, name: item.name, args: parseArgs(item.arguments) });
    }
  }
  if (!text && !calls.length) text = streamed;
  if (!text && !calls.length) return { kind: 'refused' };
  return {
    kind: 'done',
    message: { role: 'assistant', text, calls, ...(items.length ? { native: { provider: 'openai' as const, items, id: response.id } } : {}) },
    usage: usageOf(response?.usage),
  };
}

export async function openaiTurn(req: TurnRequest): Promise<TurnResult> {
  const { opt } = req;
  const tools = req.tools ?? [];
  const { previousId, messages } = unsent(req.reviewer ? { ...req, keep: undefined } : req, 'openai');
  const payload = {
    model: req.model,
    ...(opt.effort ? { reasoning: { effort: opt.effort } } : {}),
    ...(opt.priority && !req.reviewer ? { service_tier: 'priority' } : {}),
    // A kept conversation includes the system prompt, but not the tools.
    ...(previousId ? { previous_response_id: previousId } : {}),
    input: [...(previousId ? [] : [{ role: 'developer', content: tools.length ? [cachedText(req.system)] : req.system }]), ...toInput(messages)],
    ...(tools.length
      ? {
          tools: tools.map((t) => ({ type: 'function', name: t.name, description: t.description, parameters: t.schema, strict: t.strict ?? true })),
          // Hidden reasoning comes back encrypted, so the conversation can be sent in full if needed.
          include: ['reasoning.encrypted_content'],
        }
      : {}),
    text: {
      ...(req.format ? { format: { type: 'json_schema', name: req.format.name, strict: true, schema: req.format.schema } } : {}),
      ...(opt.verbosity ? { verbosity: opt.verbosity } : {}),
    },
    // The agent's growing conversation is cached by default, and the mark on the system prompt lets
    // every new chat reuse system prompt + tools (needs 1,024 tokens). A digest call is cached only where
    // marked: writing costs 25% extra, wasted on a prompt that is never repeated.
    ...(!tools.length && req.model.startsWith('gpt-6') ? { prompt_cache_options: { mode: 'explicit' } } : {}),
    max_output_tokens: 32_000,
    store: !req.reviewer && !!req.keep,
    stream: true,
  };
  const url = req.reviewer?.url ?? `${OPENAI_API}/responses`;
  const token = req.reviewer ? await req.reviewer.token() : req.apiKey;
  if (req.trace) Object.assign(req.trace, { endpoint: `POST ${url}`, request: payload });
  const res = await fetch(url, {
    method: 'POST',
    signal: req.signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  req.onStart?.();

  if (!res.ok || !res.body) {
    const body = await res.json().catch(() => ({}));
    if (req.trace) req.trace.response = { status: res.status, ...body };
    if (body?.error?.code === 'previous_response_not_found') return { kind: 'lost', message: body.error.message };
    return { kind: 'http', status: res.status, code: body?.error?.code ?? '', message: body?.error?.message ?? '' };
  }

  // Read server-sent events until the response completes.
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let streamed = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (!data || data === '[DONE]') continue;
      let ev: any;
      try {
        ev = JSON.parse(data);
      } catch {
        continue;
      }
      if (req.trace && /^response\.(completed|incomplete|failed)$|^error$/.test(ev.type)) req.trace.response = ev.response ?? ev;
      switch (ev.type) {
        case 'response.output_text.delta':
          streamed += ev.delta ?? '';
          req.onText?.(streamed);
          break;
        case 'response.refusal.done':
          return { kind: 'refused' };
        case 'response.completed':
          return toMessage(ev.response, streamed);
        case 'response.incomplete':
          return { kind: 'incomplete' };
        case 'response.failed':
        case 'error': {
          const e = ev.response?.error ?? ev.error ?? ev;
          return { kind: 'http', status: 500, code: e?.code ?? '', message: e?.message ?? '' };
        }
      }
    }
  }
  return streamed ? toMessage({ output: [] }, streamed) : { kind: 'network' };
}
