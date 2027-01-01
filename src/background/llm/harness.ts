// The shared model harness (SPEC §10, §12): one entry point for every model call,
// whichever provider serves it. It picks the provider translator, applies the
// timeout, retries with a smaller request when a model rejects an option, turns API
// errors into friendly messages, and (for JSON replies) validates every reply and
// retries once with the validation errors.

import type { Exchange } from '../../shared/exchange';
import type { AppError, Result } from '../../shared/types';
import { isClaude, REVIEWER_LIMIT_MESSAGE } from '../../shared/types';
import { parseAndValidate, repairText, type Schema } from '../../shared/validate';
import { ANTHROPIC_API, anthropicTurn } from './anthropic';
import { OPENAI_API, openaiTurn } from './openai';
import { addUsage, noUsage, type CallEffort, type ModelAccess, type Msg, type Options, type TurnRequest, type TurnResult, type Usage } from './types';

export type { CallEffort, Usage } from './types';

export const TIMEOUT_MS = 150_000;

/** Counters read by the e2e tests: requests made, and replies that failed validation. */
export const stats = { calls: 0, invalid: 0, repaired: 0 };

export type Fail = { ok: false; error: AppError };
export const fail = (code: AppError['code'], message: string): Fail => ({ ok: false, error: { code, message } });

/** Warm up DNS + TLS to the model APIs while the page is being read, so the real request starts sooner. */
export function preconnect() {
  for (const url of [`${OPENAI_API}/models`, `${ANTHROPIC_API}/v1/models`]) {
    fetch(url, { method: 'HEAD', cache: 'no-store' }).catch(() => {});
  }
}

export function classify(status: number, code: string, message: string, model: string): Fail {
  if (code === 'reviewer_limit') return fail('reviewer_limit', REVIEWER_LIMIT_MESSAGE);
  if (code === 'reviewer_quota') {
    return fail('reviewer_quota', 'EasyDigest’s hosted OpenAI account has run out of API credit or reached its spending limit. Contact EasyDigest support to continue testing.');
  }
  const billing = isClaude(model) ? 'platform.claude.com' : 'platform.openai.com';
  if (status === 401 || code === 'invalid_api_key' || code === 'authentication_error') {
    return fail('bad_key', 'It may be mistyped, revoked or from another project. Check it in settings.');
  }
  if (status === 404 || code === 'model_not_found' || /model.*(does not exist|not found|do not have access)/i.test(message)) {
    return fail('bad_model', `Model "${model}" isn't available for this key. Pick another one in settings.`);
  }
  if (code === 'insufficient_quota' || /credit balance is too low/i.test(message) || (status === 429 && /quota|billing/i.test(message))) {
    return fail('quota', `Add credit at ${billing}, or use a different key in settings.`);
  }
  if (status === 429 || code === 'rate_limit_exceeded') {
    return fail('rate_limit', 'Too many requests in a short time. Wait a moment and try again.');
  }
  if (status >= 500) return fail('server', `The model API returned an error (${status}). Try again in a moment.`);
  return fail('unknown', message || `The model API returned an error (${status}).`);
}

export function missingKey(model: string): Fail {
  const provider = isClaude(model) ? 'Anthropic' : 'OpenAI';
  return fail('no_key', `Add your ${provider} API key in EasyDigest Settings.`);
}

/** Both APIs start to reply within a few seconds, even when the model thinks for long. */
const START_MS = 25_000;

/**
 * One request to whichever provider serves the model, with a timeout. A request that gets no reply
 * at all is sent once more: it is usually a connection that died while the browser was idle.
 */
export async function sendTurn(
  req: Omit<TurnRequest, 'signal' | 'onStart'>,
  timeoutMs = TIMEOUT_MS,
  onUsage?: (usage: Usage | undefined) => void,
): Promise<TurnResult> {
  const run = async (startMs: number) => {
    const result = await attempt(req, timeoutMs, startMs);
    try {
      onUsage?.(result?.kind === 'done' ? result.usage : undefined);
    } catch {
      // Reporting cannot change the result of a model call.
    }
    return result;
  };
  return (await run(START_MS)) ?? (await run(timeoutMs))!;
}

/** Null if the reply had not started after `startMs` (and there was time left). */
async function attempt(req: Omit<TurnRequest, 'signal' | 'onStart'>, timeoutMs: number, startMs: number): Promise<TurnResult | null> {
  const controller = new AbortController();
  let silent = false;
  const cancel = () => controller.abort();
  req.cancel?.addEventListener('abort', cancel);
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startTimer = setTimeout(() => {
    silent = startMs < timeoutMs;
    controller.abort();
  }, startMs);
  // Belt and braces: touching an extension API resets the worker's idle timer.
  const keepAlive = setInterval(() => globalThis.chrome?.runtime?.getPlatformInfo?.().catch(() => {}), 20_000);
  stats.calls++;
  try {
    const full = { ...req, signal: controller.signal, onStart: () => clearTimeout(startTimer) };
    const r = await (isClaude(req.model) ? anthropicTurn(full) : openaiTurn(full));
    return silent ? null : r;
  } catch (e) {
    if (silent) return null;
    return (e as Error).name === 'AbortError' ? { kind: 'timeout' } : { kind: 'network' };
  } finally {
    clearTimeout(timer);
    clearTimeout(startTimer);
    clearInterval(keepAlive);
    req.cancel?.removeEventListener('abort', cancel);
  }
}

/**
 * When a request fails with a 400, see whether the model rejected one of the optional
 * settings; if so switch it off and return true so the caller retries.
 */
export function relaxOptions(opt: Options, message: string): boolean {
  if (opt.verbosity && /verbosity/i.test(message)) {
    opt.verbosity = null;
  } else if (opt.priority && /service.?tier|priority/i.test(message)) {
    opt.priority = false;
  } else if (opt.effort === 'none' && /effort|'none'|"none"/i.test(message)) {
    opt.effort = 'low';
  } else if (opt.effort && /reasoning|thinking/i.test(message)) {
    opt.effort = null;
  } else {
    return false;
  }
  return true;
}

// ---------- JSON calls (the digest) ----------

/** Filled in by callStructured when passed: what happened, for the baseline benchmark. */
export interface CallReport {
  /** Model request attempts, including a retry after a silent connection. */
  requests: number;
  /** The first reply parsed and fitted the schema. */
  firstValid: boolean;
  /** A reply passed validation (on the first try or after the repair). */
  valid: boolean;
  /** A repair request (with the validation errors) was sent. */
  repaired: boolean;
  /** Validation errors of each rejected reply. */
  errors: string[][];
  usage: Usage;
}

export function newReport(): CallReport {
  return { requests: 0, firstValid: false, valid: false, repaired: false, errors: [], usage: noUsage() };
}

export interface StructuredCall extends ModelAccess {
  model: string;
  effort: CallEffort;
  /** Ask for terser output (GPT-5-style `text.verbosity`). Dropped if the model refuses it. */
  verbosity?: 'low' | 'medium' | 'high';
  /** OpenAI priority processing (faster, costs more). Dropped if not available. */
  priority?: boolean;
  system: string;
  /** Start of the prompt that later calls repeat word for word (with the same schema): cached. */
  shared?: string;
  user: string;
  schemaName: string;
  schema: object;
  timeoutMs?: number;
  /** Called with all text received so far, as the model writes it. */
  onText?: (soFar: string) => void;
  /** Extra checks beyond the schema (e.g. ids that must match); return problems found. */
  check?: (data: any) => string[];
  report?: CallReport;
  /** Filled in with the exact request and response of the last attempt. */
  trace?: Exchange;
}

/** One JSON reply that follows `schema`: validated, and retried once with the errors if it doesn't. */
export async function callStructured<T>(call: StructuredCall): Promise<Result<T>> {
  if (!call.apiKey && !call.reviewer) return missingKey(call.model);
  const opt: Options = { effort: call.effort, verbosity: call.verbosity ?? null, priority: !!call.priority };
  const messages: Msg[] = [{ role: 'user', content: call.user, shared: call.shared }];
  let last: Fail = fail('unknown', 'Something went wrong.');
  let repaired = false;
  let validated = 0;

  const report = call.report;
  // Up to 5 turns: one repair for a reply that fails validation, a retry for a
  // cut-off reply, and fallbacks for models that reject an option.
  for (let i = 0; i < 5; i++) {
    const r = await sendTurn(
      { apiKey: call.apiKey, reviewer: call.reviewer, model: call.model, system: call.system, messages, opt, format: { name: call.schemaName, schema: call.schema }, onText: call.onText, trace: call.trace },
      call.timeoutMs,
      report && ((usage) => {
        report.requests++;
        if (usage) addUsage(report.usage, usage);
      }),
    );
    switch (r.kind) {
      case 'done': {
        // Validate every reply against the schema we asked for (plus any extra checks).
        const { data, errors } = parseAndValidate<T>(r.message.text, call.schema as Schema);
        const all = data !== undefined && call.check ? call.check(data) : errors;
        validated++;
        if (!all.length) {
          if (call.report) {
            call.report.valid = true;
            if (validated === 1) call.report.firstValid = true;
          }
          if (repaired) stats.repaired++;
          return { ok: true, data: data as T };
        }
        stats.invalid++;
        call.report?.errors.push(all);
        if (repaired) {
          return fail('bad_json', `The model's reply didn't match the expected format, even after a retry (${all[0]}).`);
        }
        // Retry once, telling the model exactly what was wrong.
        messages.push({ role: 'assistant', text: r.message.text.slice(0, 6000), calls: [] }, { role: 'user', content: repairText(all) });
        repaired = true;
        if (call.report) call.report.repaired = true;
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
        if ((r.status === 400 || r.status === 403) && relaxOptions(opt, r.message)) continue;
        return classify(r.status, r.code, r.message, call.model);
    }
  }
  return last;
}
