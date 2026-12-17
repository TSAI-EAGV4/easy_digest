// OpenAI Responses API client with structured outputs and friendly errors (SPEC §10, §12).
//
// Requests are streamed. An MV3 service worker is shut down if a fetch() response
// takes more than 30 s to arrive, and a reasoning model can think for longer than
// that on a long page. With streaming, response headers arrive immediately and
// events keep flowing, so the worker stays alive until the digest is complete.

import type { AppError, Effort, Result } from '../shared/types';

const API = 'https://api.openai.com/v1';
export const TIMEOUT_MS = 150_000;

/** Counter read by the e2e tests to check that cached views make no requests. */
export const stats = { calls: 0 };

/** 'none' = no reasoning at all; used for the fast first view. */
export type CallEffort = Effort | 'none';

export interface StructuredCall {
  apiKey: string;
  model: string;
  effort: CallEffort;
  /** Ask for terser output (GPT-5-style `text.verbosity`). Dropped if the model refuses it. */
  verbosity?: 'low' | 'medium' | 'high';
  /** OpenAI priority processing (faster, costs more). Dropped if not available. */
  priority?: boolean;
  system: string;
  user: string;
  schemaName: string;
  schema: object;
  timeoutMs?: number;
  /** Called with all text received so far, as the model writes it. */
  onText?: (soFar: string) => void;
}

type Fail = { ok: false; error: AppError };
const fail = (code: AppError['code'], message: string): Fail => ({ ok: false, error: { code, message } });

function classify(status: number, code: string, message: string, model: string): Fail {
  if (status === 401 || code === 'invalid_api_key') {
    return fail('bad_key', 'It may be mistyped, revoked or from another project. Check it in settings.');
  }
  if (status === 404 || code === 'model_not_found' || /model.*(does not exist|not found|do not have access)/i.test(message)) {
    return fail('bad_model', `Model "${model}" isn't available for this key. Pick another one in settings.`);
  }
  if (code === 'insufficient_quota' || (status === 429 && /quota|billing/i.test(message))) {
    return fail('quota', 'Add credit at platform.openai.com, or use a different key in settings.');
  }
  if (status === 429 || code === 'rate_limit_exceeded') {
    return fail('rate_limit', 'Too many requests in a short time. Wait a moment and try again.');
  }
  if (status >= 500) return fail('server', `OpenAI returned an error (${status}). Try again in a moment.`);
  return fail('unknown', message || `OpenAI returned an error (${status}).`);
}

/** Pull the JSON text out of a completed Responses API object. */
function outputText(response: any): string | null {
  for (const item of response?.output ?? []) {
    if (item.type !== 'message') continue;
    for (const c of item.content ?? []) {
      if (c.type === 'output_text' && typeof c.text === 'string') return c.text;
    }
  }
  return null;
}

type Attempt =
  | { kind: 'done'; text: string }
  | { kind: 'incomplete'; reason: string }
  | { kind: 'refused' }
  | { kind: 'http'; status: number; code: string; message: string }
  | { kind: 'timeout' }
  | { kind: 'network' };

/** What a request may include; options the model rejects are switched off and the request is retried. */
interface Options {
  effort: CallEffort | null;
  verbosity: StructuredCall['verbosity'] | null;
  priority: boolean;
}

/** Warm up DNS + TLS to OpenAI while the page is being read, so the real request starts sooner. */
export function preconnect() {
  fetch(`${API}/models`, { method: 'HEAD', cache: 'no-store' }).catch(() => {});
}

async function attempt(call: StructuredCall, opt: Options): Promise<Attempt> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), call.timeoutMs ?? TIMEOUT_MS);
  // Belt and braces: touching an extension API resets the worker's idle timer.
  const keepAlive = setInterval(() => chrome.runtime.getPlatformInfo().catch(() => {}), 20_000);
  stats.calls++;
  try {
    const res = await fetch(`${API}/responses`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${call.apiKey}` },
      body: JSON.stringify({
        model: call.model,
        ...(opt.effort ? { reasoning: { effort: opt.effort } } : {}),
        ...(opt.priority ? { service_tier: 'priority' } : {}),
        input: [
          { role: 'developer', content: call.system },
          { role: 'user', content: call.user },
        ],
        text: {
          format: { type: 'json_schema', name: call.schemaName, strict: true, schema: call.schema },
          ...(opt.verbosity ? { verbosity: opt.verbosity } : {}),
        },
        max_output_tokens: 32_000,
        store: false,
        stream: true,
      }),
    });

    if (!res.ok || !res.body) {
      let code = '';
      let message = '';
      try {
        const body = await res.json();
        code = body?.error?.code ?? '';
        message = body?.error?.message ?? '';
      } catch {
        /* not JSON */
      }
      return { kind: 'http', status: res.status, code, message };
    }

    // Read server-sent events until the response completes.
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let deltas = '';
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
        switch (ev.type) {
          case 'response.output_text.delta':
            deltas += ev.delta ?? '';
            call.onText?.(deltas);
            break;
          case 'response.refusal.done':
            return { kind: 'refused' };
          case 'response.completed': {
            const text = outputText(ev.response) ?? deltas;
            return text ? { kind: 'done', text } : { kind: 'refused' };
          }
          case 'response.incomplete':
            return { kind: 'incomplete', reason: ev.response?.incomplete_details?.reason ?? '' };
          case 'response.failed':
          case 'error': {
            const e = ev.response?.error ?? ev.error ?? ev;
            return { kind: 'http', status: 500, code: e?.code ?? '', message: e?.message ?? '' };
          }
        }
      }
    }
    return deltas ? { kind: 'done', text: deltas } : { kind: 'network' };
  } catch (e) {
    return (e as Error).name === 'AbortError' ? { kind: 'timeout' } : { kind: 'network' };
  } finally {
    clearTimeout(timer);
    clearInterval(keepAlive);
  }
}

export async function callStructured<T>(call: StructuredCall): Promise<Result<T>> {
  if (!call.apiKey) {
    return fail('no_key', 'Paste a key in settings, or add it to .env and rebuild the extension.');
  }
  const opt: Options = { effort: call.effort, verbosity: call.verbosity ?? null, priority: !!call.priority };
  let last: Fail = fail('unknown', 'Something went wrong.');

  // Up to 5 attempts: a retry for unreadable/cut-off replies, and fallbacks for
  // models that reject an option (effort "none", verbosity, priority, or reasoning at all).
  for (let i = 0; i < 5; i++) {
    const r = await attempt(call, opt);
    switch (r.kind) {
      case 'done':
        try {
          return { ok: true, data: JSON.parse(r.text) as T };
        } catch {
          last = fail('bad_json', 'The model returned an unreadable reply. Try again.');
          continue;
        }
      case 'incomplete':
        last = fail('bad_json', 'The reply was cut short. Try again, or pick a lower reasoning effort in settings.');
        continue;
      case 'refused':
        return fail('bad_json', 'The model declined to digest this page.');
      case 'timeout':
        return fail('timeout', 'Try again, or pick a lower reasoning effort in settings for faster replies.');
      case 'network':
        return fail('network', 'Check your internet connection and try again.');
      case 'http':
        if (r.status === 400 || r.status === 403) {
          const m = r.message;
          if (opt.verbosity && /verbosity/i.test(m)) {
            opt.verbosity = null;
            continue;
          }
          if (opt.priority && /service.?tier|priority/i.test(m)) {
            opt.priority = false;
            continue;
          }
          if (opt.effort === 'none' && /effort|'none'|"none"/i.test(m)) {
            opt.effort = 'low';
            continue;
          }
          if (opt.effort && /reasoning/i.test(m)) {
            opt.effort = null;
            continue;
          }
        }
        return classify(r.status, r.code, r.message, call.model);
    }
  }
  return last;
}

const EXCLUDE =
  /(audio|realtime|tts|transcribe|image|embedding|search|moderation|instruct|dall-e|whisper|davinci|babbage|healthcare|computer-use|deep-research)/i;

/** Text models available to this key, newest families first. */
export async function listModels(apiKey: string): Promise<Result<string[]>> {
  if (!apiKey) return fail('no_key', 'Add an OpenAI key first.');
  let res: Response;
  try {
    res = await fetch(`${API}/models`, { headers: { authorization: `Bearer ${apiKey}` } });
  } catch {
    return fail('network', "Couldn't reach OpenAI.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return classify(res.status, body?.error?.code ?? '', body?.error?.message ?? '', '');
  }
  const body = await res.json();
  const ids: string[] = (body.data ?? [])
    .map((m: { id: string }) => m.id)
    .filter((id: string) => /^(gpt-|o\d|chatgpt-)/.test(id) && !EXCLUDE.test(id))
    .filter((id: string) => !/-\d{4}-\d{2}-\d{2}$/.test(id) && !/-\d{4}$/.test(id)); // skip dated snapshots
  const version = (id: string) => {
    const m = id.match(/^gpt-(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : 0;
  };
  ids.sort((a, b) => version(b) - version(a) || a.localeCompare(b));
  return { ok: true, data: ids };
}
