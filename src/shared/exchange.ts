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
  /** Position in the request's message list. */
  index: number;
}

export interface RequestView {
  system: string;
  tools: Array<{ name: string; description: string; schema: unknown }>;
  /** Everything else that was set: model, effort, limits. */
  settings: Record<string, unknown>;
  entries: Entry[];
  /** How many messages the request carries (without the system prompt). */
  count: number;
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
function entriesOf(item: any, index: number, role = item.role as string | undefined): Entry[] {
  if (typeof item === 'string') return [{ kind: role === 'assistant' ? 'text' : 'user', body: maybeJson(item), index }];
  switch (item.type) {
    case 'reasoning':
    case 'thinking':
    case 'redacted_thinking': {
      const summary = item.thinking || (item.summary ?? []).map((s: any) => s.text).join('\n');
      return [{ kind: 'thinking', body: summary || 'Hidden by the provider: the model’s private reasoning is only sent encrypted.', index }];
    }
    case 'function_call':
      return [{ kind: 'call', name: item.name, body: maybeJson(item.arguments), index }];
    case 'tool_use':
      return [{ kind: 'call', name: item.name, body: item.input, index }];
    case 'function_call_output':
      return [{ kind: 'result', body: maybeJson(item.output), index }];
    case 'tool_result':
      return [{ kind: 'result', body: maybeJson(item.content), index }];
    case 'text':
    case 'output_text':
    case 'input_text':
      return entriesOf(item.text, index, role);
  }
  if (Array.isArray(item.content)) return item.content.flatMap((b: any) => entriesOf(b, index, role));
  return entriesOf(String(item.content ?? ''), index, role);
}

export function readRequest(request: any): RequestView {
  const { input, messages, system, tools = [], instructions: _i, ...settings } = request;
  const isDeveloper = (m: any) => m.role === 'developer';
  const list: any[] = messages ?? (input ?? []).filter((m: any) => !isDeveloper(m));
  return {
    system: system ?? input?.find(isDeveloper)?.content ?? '',
    tools: tools.map((t: any) => ({ name: t.name, description: t.description, schema: t.parameters ?? t.input_schema })),
    settings,
    entries: list.flatMap((m, i) => entriesOf(m, i)),
    count: list.length,
  };
}

/** What the model replied: its (hidden) reasoning, text and tool calls. */
export function readResponse(response: any): Entry[] {
  const items: any[] = response?.output ?? response?.content ?? [];
  return items.flatMap((m, i) => entriesOf(m, i, 'assistant'));
}
