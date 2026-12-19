// Claude client (e.g. claude-haiku-5-5) using the official Anthropic SDK: one streamed
// Messages request with the JSON schema as the output format, returned in the same
// shape as the OpenAI client's, so validation and the one-retry repair in
// callStructured (openai.ts) are shared.

import Anthropic from '@anthropic-ai/sdk';
import { jsonSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/json-schema';
import { repairText } from '../shared/validate';
import type { Attempt, Options, Repair, StructuredCall } from './openai';

export const ANTHROPIC_API = 'https://api.anthropic.com';

// The key lives only in this service worker (never in the page), like the OpenAI key.
const client = (apiKey: string) => new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1 });

export async function anthropicAttempt(call: StructuredCall, opt: Options, repair: Repair | null, signal: AbortSignal): Promise<Attempt> {
  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: call.user },
    ...(repair
      ? ([
          { role: 'assistant', content: repair.previous.slice(0, 6000) },
          { role: 'user', content: repairText(repair.errors) },
        ] as Anthropic.MessageParam[])
      : []),
  ];
  try {
    const stream = client(call.apiKey).messages.stream(
      {
        model: call.model,
        max_tokens: 32_000,
        system: call.system,
        messages,
        // Effort "none" (the fast first view) turns thinking off; other efforts set its depth.
        ...(opt.effort === 'none'
          ? { thinking: { type: 'disabled' as const }, output_config: { effort: 'low' as const, format: jsonSchemaOutputFormat(call.schema as any) } }
          : { output_config: { ...(opt.effort ? { effort: opt.effort } : {}), format: jsonSchemaOutputFormat(call.schema as any) } }),
      },
      { signal },
    );
    stream.on('text', (_delta, snapshot) => call.onText?.(snapshot));
    const msg = await stream.finalMessage();

    if (msg.stop_reason === 'max_tokens') return { kind: 'incomplete', reason: 'max_output_tokens' };
    if (msg.stop_reason === 'refusal') return { kind: 'refused' };
    const text = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    if (!text) return { kind: 'network' };
    const u = msg.usage;
    const cached = u.cache_read_input_tokens ?? 0;
    return {
      kind: 'done',
      text,
      // Same field names as OpenAI's usage, so the report code is shared.
      usage: {
        input_tokens: u.input_tokens + cached + (u.cache_creation_input_tokens ?? 0),
        input_tokens_details: { cached_tokens: cached },
        output_tokens: u.output_tokens,
      },
    };
  } catch (e) {
    if (e instanceof Anthropic.APIUserAbortError) return { kind: 'timeout' };
    if (e instanceof Anthropic.APIConnectionError) return { kind: 'network' };
    if (e instanceof Anthropic.APIError) {
      const body = e.error as { error?: { type?: string; message?: string } } | undefined;
      return { kind: 'http', status: e.status ?? 0, code: body?.error?.type ?? '', message: body?.error?.message ?? e.message };
    }
    throw e;
  }
}

/** Claude models this key can use, newest first. */
export async function listClaudeModels(apiKey: string): Promise<string[]> {
  const ids: string[] = [];
  for await (const m of client(apiKey).models.list()) ids.push(m.id);
  return ids;
}
