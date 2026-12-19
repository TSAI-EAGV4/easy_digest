// Gemini API client: one streamed request with a JSON schema, returned in the same
// shape as the OpenAI client's, so validation and the one-retry repair in
// callStructured (openai.ts) work the same for both providers.

import { repairText } from '../shared/validate';
import type { Attempt, Options, Repair, StructuredCall } from './openai';

export const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta';

/** Our effort names → Gemini thinking levels ("minimal" is Gemini's near-off setting). */
const THINKING = { none: 'minimal', low: 'low', medium: 'medium', high: 'high' } as const;

export async function geminiAttempt(call: StructuredCall, opt: Options, repair: Repair | null, signal: AbortSignal): Promise<Attempt> {
  const contents = [
    { role: 'user', parts: [{ text: call.user }] },
    ...(repair
      ? [
          { role: 'model', parts: [{ text: repair.previous.slice(0, 6000) }] },
          { role: 'user', parts: [{ text: repairText(repair.errors) }] },
        ]
      : []),
  ];
  const res = await fetch(`${GEMINI_API}/models/${encodeURIComponent(call.model)}:streamGenerateContent?alt=sse`, {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', 'x-goog-api-key': call.apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: call.system }] },
      contents,
      generationConfig: {
        responseMimeType: 'application/json',
        responseJsonSchema: call.schema,
        ...(opt.effort ? { thinkingConfig: { thinkingLevel: THINKING[opt.effort] } } : {}),
      },
    }),
  });

  if (!res.ok || !res.body) {
    const body = await res.json().catch(() => ({}));
    const e = Array.isArray(body) ? body[0]?.error : body?.error;
    return { kind: 'http', status: res.status, code: e?.status ?? '', message: e?.message ?? '' };
  }

  // Each server-sent event is a JSON chunk: candidates[0].content.parts[].text, plus
  // usageMetadata and finishReason on the last one.
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let text = '';
  let usage: any;
  let finish = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line.startsWith('data:')) continue;
      let chunk: any;
      try {
        chunk = JSON.parse(line.slice(5));
      } catch {
        continue;
      }
      if (chunk.error) return { kind: 'http', status: chunk.error.code ?? 500, code: chunk.error.status ?? '', message: chunk.error.message ?? '' };
      const cand = chunk.candidates?.[0];
      for (const part of cand?.content?.parts ?? []) {
        if (part.text && !part.thought) {
          text += part.text;
          call.onText?.(text);
        }
      }
      if (cand?.finishReason) finish = cand.finishReason;
      if (chunk.usageMetadata) usage = chunk.usageMetadata;
    }
  }

  if (finish === 'MAX_TOKENS') return { kind: 'incomplete', reason: 'max_output_tokens' };
  if (finish && finish !== 'STOP') return { kind: 'refused' }; // SAFETY, RECITATION, …
  if (!text) return { kind: 'network' };
  return {
    kind: 'done',
    text,
    // Same field names as OpenAI's usage, so the report code is shared.
    usage: usage && {
      input_tokens: usage.promptTokenCount ?? 0,
      input_tokens_details: { cached_tokens: usage.cachedContentTokenCount ?? 0 },
      output_tokens: (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
    },
  };
}

/** Gemini text models this key can use, newest first. */
export async function listGeminiModels(apiKey: string): Promise<string[]> {
  const res = await fetch(`${GEMINI_API}/models?pageSize=200`, { headers: { 'x-goog-api-key': apiKey } });
  if (!res.ok) return [];
  const body = await res.json();
  return (body.models ?? [])
    .filter((m: any) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m: any) => String(m.name).replace(/^models\//, ''))
    .filter((id: string) => /^gemini-/.test(id) && !/(tts|image|audio|live|embedding|preview|latest|omni)/.test(id))
    .sort((a: string, b: string) => b.localeCompare(a, undefined, { numeric: true }));
}
