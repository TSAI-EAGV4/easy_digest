// Reads the exact JSON sent to and received from a model (OpenAI or Claude) into one
// plain shape, for the "Behind the scenes" view and the log transcripts.

/** One HTTP exchange with the model API. The API key travels in a header, so it is never in here. */
export interface Exchange {
  endpoint: string;
  /** The request body, as sent. */
  request: any;
  /** The model's reply (put together from the stream by the API or its SDK), or the error. Null if none arrived. */
  response: any;
}

export type EntryKind = 'user' | 'text' | 'thinking' | 'call' | 'result';

export interface Entry {
  kind: EntryKind;
  /** Tool name, for calls. */
  name?: string;
  /** Parsed JSON where the text is JSON, else the text. */
  body: unknown;
}

export interface RequestView {
  system: string;
  tools: Array<{ name: string; description: string; schema: unknown }>;
  /** Everything else that was set: model, effort, limits. */
  settings: Record<string, unknown>;
  /** The messages in this request, without the system prompt. */
  entries: Entry[];
  /** How many messages that is. */
  count: number;
  /** The earlier reply this request continues from; the provider kept everything up to it. */
  continues: string | null;
}

/** Copy with encrypted reasoning and signatures shortened: they are long and unreadable. */
export function shortenHidden<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value ?? null, function (this: any, key, v) {
      const hidden = key === 'encrypted_content' || key === 'signature' || (key === 'data' && this.type === 'redacted_thinking');
      return hidden && typeof v === 'string' && v.length > 60 ? `${v.slice(0, 16)}… [${v.length} encrypted characters]` : v;
    }),
  );
}

function maybeJson(v: unknown): unknown {
  if (typeof v !== 'string' || !/^\s*[{[]/.test(v)) return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
}

/** One OpenAI item, or one Claude message or content block, as plain entries. */
function entriesOf(item: any, role = item.role as string | undefined): Entry[] {
  if (typeof item === 'string') return [{ kind: role === 'assistant' ? 'text' : 'user', body: maybeJson(item) }];
  switch (item.type) {
    case 'reasoning':
    case 'thinking':
    case 'redacted_thinking': {
      const summary = item.thinking || (item.summary ?? []).map((s: any) => s.text).join('\n');
      return [{ kind: 'thinking', body: summary || 'Hidden by the provider: the model’s private reasoning is only sent encrypted.' }];
    }
    case 'function_call':
      return [{ kind: 'call', name: item.name, body: maybeJson(item.arguments) }];
    case 'tool_use':
      return [{ kind: 'call', name: item.name, body: item.input }];
    case 'function_call_output':
      return [{ kind: 'result', body: maybeJson(item.output) }];
    case 'tool_result':
      return [{ kind: 'result', body: maybeJson(item.content) }];
    case 'text':
    case 'output_text':
    case 'input_text':
      return entriesOf(item.text, role);
  }
  if (Array.isArray(item.content)) return item.content.flatMap((b: any) => entriesOf(b, role));
  return entriesOf(String(item.content ?? ''), role);
}

export function readRequest(request: any): RequestView {
  const { input, messages, system, tools = [], instructions: _i, ...settings } = request;
  const isDeveloper = (m: any) => m.role === 'developer';
  const prompt = system ?? input?.find(isDeveloper)?.content ?? '';
  const list: any[] = messages ?? (input ?? []).filter((m: any) => !isDeveloper(m));
  return {
    system: Array.isArray(prompt) ? prompt.map((b: any) => b.text).join('\n') : prompt,
    tools: tools.map((t: any) => ({ name: t.name, description: t.description, schema: t.parameters ?? t.input_schema })),
    settings,
    entries: list.flatMap((m) => entriesOf(m)),
    count: list.length,
    continues: request.previous_response_id ?? request.thread?.previous_message_id ?? null,
  };
}

/** What the model replied: its (hidden) reasoning, text and tool calls. */
export function readResponse(response: any): Entry[] {
  const items: any[] = response?.output ?? response?.content ?? [];
  return items.flatMap((m) => entriesOf(m, 'assistant'));
}

/**
 * For each exchange, in order: what the provider already had and was not sent again.
 * Empty for requests that carry the whole conversation.
 */
export function keptBefore(exchanges: Exchange[]): Entry[][] {
  /** The conversation up to and including each reply. */
  const upTo = new Map<string, Entry[]>();
  return exchanges.map(({ request, response }) => {
    const r = readRequest(request ?? {});
    const kept = (r.continues && upTo.get(r.continues)) || [];
    if (response?.id) upTo.set(response.id, [...kept, ...r.entries, ...readResponse(response)]);
    return kept;
  });
}
