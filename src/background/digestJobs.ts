// Coordinate generation across all open panels and keep updates tied to one saved digest.
import type { DeepResult, Digest, DigestLevelOutput, DigestRef, DigestResponse, DigestZoom, Level, PageInput, Result, Settings } from '../shared/types';
import { isClaude } from '../shared/types';
import { savedDigestLevel } from '../shared/view';
import { cacheKey, digestGeneration, getSavedDigest, putDeep, putDigest, putLevel, savedDigestData } from './cache';
import { runCore, runDeepen, runZoom } from './digest';
import { fail, newReport, type CallReport } from './llm/harness';
import { performanceReporter } from './performance';
import { getSettings } from './settings';

type OnPartial = (digest: Digest) => void;
const cores = new Map<string, { listeners: Set<OnPartial>; result: Promise<Result<DigestResponse>> }>();
const zooms = new Map<string, Promise<Result<DigestLevelOutput>>>();
const deepQueue = new Map<string, Promise<Result<DeepResult>>>();

const unavailable = () => fail('unknown', 'This saved Digest is no longer available. Reopen or regenerate it to continue.');
const changedPage = () => fail('unknown', 'The page has changed since this Digest was saved. Regenerate it to add a new reading level.');
const revisionKey = (ref: DigestRef) => `${ref.cacheKey}:${ref.generation}`;

/** Count the work inside the shared job, so concurrent readers do not multiply model usage. */
async function measuredDigest<T>(model: string, level: Level, run: (report: CallReport) => Promise<Result<T>>): Promise<Result<T>> {
  const recorder = performanceReporter().catch(() => undefined);
  const report = newReport();
  try {
    return await run(report);
  } finally {
    if (report.requests) {
      const { input, cached, written, output } = report.usage;
      void recorder.then((record) => record?.('digest', model, level, {
        model_requests: report.requests,
        input_tokens: input,
        cached_input_tokens: cached,
        cache_write_tokens: written,
        output_tokens: output,
      })).catch(() => {});
    }
  }
}

export async function generateDigest(page: PageInput, settings: Settings, force: boolean, onPartial: OnPartial): Promise<Result<DigestResponse>> {
  const key = cacheKey(page, settings.model);
  let job = cores.get(key);
  if (!job) {
    const listeners = new Set<OnPartial>();
    const result = (async (): Promise<Result<DigestResponse>> => {
      // Another tab can save a Digest between this tab's initial cache check and starting a job.
      const saved = !force && await getSavedDigest(key);
      if (saved) return { ok: true, data: { ...savedDigestData(key, saved), cached: true } };
      const core = await measuredDigest(settings.model, 0, (report) => runCore(page, settings, (digest) => {
        for (const listener of listeners) listener(digest);
      }, report));
      if (!core.ok) return core;
      const entry = await putDigest(page, settings.model, core.data);
      return { ok: true, data: { ...savedDigestData(key, entry), cached: false } };
    })().finally(() => cores.delete(key));
    job = { listeners, result };
    cores.set(key, job);
  }
  job.listeners.add(onPartial);
  try {
    return await job.result;
  } finally {
    job.listeners.delete(onPartial);
  }
}

async function getGeneration(ref: DigestRef) {
  const entry = await getSavedDigest(ref.cacheKey);
  return entry && digestGeneration(entry) === ref.generation ? entry : null;
}

async function settingsFor(model: string) {
  const settings = await getSettings();
  return {
    ...settings,
    model,
    apiKeyOverride: isClaude(model) === isClaude(settings.model) ? settings.apiKeyOverride : '',
  };
}

export function generateZoom(page: PageInput, ref: DigestRef, level: DigestZoom): Promise<Result<DigestLevelOutput>> {
  const key = `${revisionKey(ref)}:${level}`;
  const existing = zooms.get(key);
  if (existing) return existing;
  const result = (async (): Promise<Result<DigestLevelOutput>> => {
    const entry = await getGeneration(ref);
    if (!entry) return unavailable();
    const cached = savedDigestLevel(entry.digest, level);
    if (cached) return { ok: true, data: cached };
    if (cacheKey(page, entry.model) !== ref.cacheKey) return changedPage();
    const settings = await settingsFor(entry.model);
    const generated = await measuredDigest(entry.model, level, (report) => runZoom(page, entry.digest, level, settings, report));
    if (!generated.ok) return generated;
    return await putLevel(ref, generated.data) ? generated : unavailable();
  })().finally(() => zooms.delete(key));
  zooms.set(key, result);
  return result;
}

export function generateDeep(page: PageInput, ref: DigestRef, ids: string[]): Promise<Result<DeepResult>> {
  const key = revisionKey(ref);
  const run = async (): Promise<Result<DeepResult>> => {
    const entry = await getGeneration(ref);
    if (!entry) return unavailable();
    const requested = entry.digest.points.map(({ id }) => id).filter((id) => ids.includes(id));
    const cached = requested.flatMap((id) => entry.deep[2]?.[id] ?? []);
    const missing = requested.filter((id) => !entry.deep[2]?.[id]);
    if (!missing.length) return { ok: true, data: { level: 2, points: cached } };
    if (cacheKey(page, entry.model) !== ref.cacheKey) return changedPage();
    const settings = await settingsFor(entry.model);
    const generated = await measuredDigest(entry.model, 2, (report) => runDeepen(page, entry.digest, 2, missing, settings, report));
    if (!generated.ok) return generated;
    if (!(await putDeep(ref, generated.data))) return unavailable();
    return { ok: true, data: { level: 2, points: [...cached, ...generated.data.points] } };
  };
  // Overlapping +2 requests reuse whatever the previous request just saved.
  const result = (deepQueue.get(key) ?? Promise.resolve()).then(run, run).finally(() => {
    if (deepQueue.get(key) === result) deepQueue.delete(key);
  });
  deepQueue.set(key, result);
  return result;
}
