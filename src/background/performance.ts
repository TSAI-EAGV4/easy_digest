import {
  validPerformanceLevel,
  type PerformanceCounts,
  type PerformanceFeature,
  type PerformanceRequest,
  type PerformanceRow,
} from '../shared/performance';
import { isClaude, isKnownModel, type Level } from '../shared/types';
import { hostedTokenProvider, sessionAccountId } from './account';
import { fail } from './llm/harness';
import type { Usage } from './llm/types';
import { hostedPerformancePreference, recordHostedPerformance } from './mcp';

const url = typeof __HOSTED_MCP_URL__ === 'string' ? __HOSTED_MCP_URL__ : '';
const PREFERENCE_KEY = 'performanceConsent:v1';
const PREFERENCE_MS = 15 * 60 * 1000;
const BATCH_MS = 10_000;
const VIEW_LIMIT = 1_000;
const TOKEN_LIMIT = 100_000_000;
const LIMITS: PerformanceCounts = {
  views: VIEW_LIMIT,
  reuses: VIEW_LIMIT,
  model_requests: VIEW_LIMIT,
  input_tokens: TOKEN_LIMIT,
  cached_input_tokens: TOKEN_LIMIT,
  cache_write_tokens: TOKEN_LIMIT,
  output_tokens: TOKEN_LIMIT,
};
const FIELDS = Object.keys(LIMITS) as Array<keyof PerformanceCounts>;
const ZERO: PerformanceCounts = {
  views: 0, reuses: 0, model_requests: 0, input_tokens: 0, cached_input_tokens: 0, cache_write_tokens: 0, output_tokens: 0,
};

interface Consent {
  account: string;
  enabled: boolean;
  expiresAt: number;
}

interface Session extends Consent {
  revision: number;
  rows: Map<string, PerformanceRow>;
  timer?: ReturnType<typeof setTimeout>;
  loading?: Promise<void>;
}

type PerformanceRecorder = (
  feature: PerformanceFeature,
  model: string,
  level: Level | null,
  counts: Partial<PerformanceCounts>,
) => void;

let current: Session | undefined;
let preferences: Promise<unknown> = Promise.resolve();

function discard(state: Session) {
  state.revision++;
  state.rows.clear();
  clearTimeout(state.timer);
  state.timer = undefined;
}

function session(account: string): Session {
  if (current?.account === account) return current;
  if (current) discard(current);
  current = { account, enabled: false, expiresAt: 0, revision: 0, rows: new Map() };
  return current;
}

export async function clearPerformanceSession() {
  if (current) discard(current);
  current = undefined;
  await chrome.storage.session.remove(PREFERENCE_KEY);
}

async function remember(state: Session, enabled: boolean) {
  if (current !== state) return;
  if (!enabled || enabled !== state.enabled) discard(state);
  state.enabled = enabled;
  state.expiresAt = Date.now() + PREFERENCE_MS;
  const preference: Consent = { account: state.account, enabled, expiresAt: state.expiresAt };
  await chrome.storage.session.set({ [PREFERENCE_KEY]: preference }).catch(() => {});
}

async function loadConsent(state: Session) {
  const revision = state.revision;
  const stored = (await chrome.storage.session.get(PREFERENCE_KEY).catch(() => ({} as Record<string, unknown>)))[PREFERENCE_KEY] as Consent | undefined;
  if (current !== state || revision !== state.revision) return;
  if (stored?.account === state.account && stored.expiresAt > Date.now()) {
    state.enabled = stored.enabled === true;
    state.expiresAt = stored.expiresAt;
    return;
  }
  const token = await hostedTokenProvider(state.account);
  if (!token) return;
  const result = await hostedPerformancePreference({ url, token });
  if (current !== state || revision !== state.revision) return;
  if (result.ok) await remember(state, result.data.enabled);
  else {
    discard(state);
    state.enabled = false;
    state.expiresAt = Date.now() + 60_000;
  }
}

function schedule(state: Session) {
  state.timer ??= setTimeout(() => {
    state.timer = undefined;
    const rows = [...state.rows.values()];
    state.rows.clear();
    if (!state.enabled || current !== state || !rows.length) return;
    const revision = state.revision;
    void hostedTokenProvider(state.account).then(async (token) => {
      if (token && state.enabled && state.revision === revision && current === state) {
        await recordHostedPerformance({ url, token }, crypto.randomUUID(), rows);
      }
    }).catch(() => {});
  }, BATCH_MS);
}

/** Capture consent for this action. A later withdrawal or account change invalidates the recorder. */
export async function performanceReporter(expectedAccount?: string): Promise<PerformanceRecorder | undefined> {
  if (!url) return;
  const account = await sessionAccountId().catch(() => null);
  if (!account || (expectedAccount !== undefined && account !== expectedAccount)) return;
  const state = session(account);
  if (state.expiresAt <= Date.now()) {
    state.loading ??= loadConsent(state).finally(() => { state.loading = undefined; });
    await state.loading;
  }
  if (current !== state || !state.enabled) return;
  const revision = state.revision;
  return (feature, model, level, counts) => {
    if (current !== state || revision !== state.revision || !state.enabled
      || !isKnownModel(model) || !validPerformanceLevel(feature, level)) return;
    const provider = isClaude(model) ? 'anthropic' : 'openai';
    const key = `${feature}:${provider}:${level}`;
    const row = { ...(state.rows.get(key) ?? { feature, provider, level, ...ZERO }) } satisfies PerformanceRow;
    for (const field of FIELDS) {
      const value = counts[field] ?? 0;
      if (!Number.isSafeInteger(value) || value < 0 || row[field] + value > LIMITS[field]) return;
      row[field] += value;
    }
    state.rows.set(key, row);
    schedule(state);
  };
}

export function modelPerformance(usage?: Usage): Partial<PerformanceCounts> {
  return {
    model_requests: 1,
    input_tokens: usage?.input ?? 0,
    cached_input_tokens: usage?.cached ?? 0,
    cache_write_tokens: usage?.written ?? 0,
    output_tokens: usage?.output ?? 0,
  };
}

export function handlePerformancePreference(request: PerformanceRequest) {
  const owner = sessionAccountId().catch(() => null);
  const result = preferences.then(async () => {
    if (!url) return { ok: true as const, data: { enabled: false, available: false } };
    const account = await owner;
    const token = account && await hostedTokenProvider(account);
    if (!account || !token) return fail('sign_in', 'Sign in to share performance metrics.');
    const state = session(account);
    const enabled = request.type === 'setPerformance' ? request.enabled : undefined;
    if (request.type === 'setPerformance' && typeof enabled !== 'boolean') {
      return fail('unknown', 'Choose whether to share performance metrics.');
    }
    if (enabled === false) await remember(state, false);
    if (enabled === true) discard(state);
    const response = await hostedPerformancePreference({ url, token }, enabled);
    if (response.ok) await remember(state, response.data.enabled);
    return response;
  });
  preferences = result.catch(() => {});
  return result;
}
