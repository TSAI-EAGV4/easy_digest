// The model calls (SPEC §10):
//   core   — level 0 only, streamed so the overlay fills in as the model writes
//   overview levels — -3, -2 and the -1 overview, from the page alone, run alongside core
//   point details   — each point's -1 gist and +1 detail, run once core has its points
//   deepen — +2 / +3, only for the points someone zooms into
//
// Splitting the old single call this way cut time-to-first-view by more than half:
// the first call writes ~3x fewer tokens. Prompt caches only match requests with the
// same schema, so the page is cached for the deepen calls, which repeat it with each zoom.

import type {
  DeepLevel,
  DeepResult,
  Digest,
  DigestCore,
  LevelsResult,
  OverviewLevels,
  PageInput,
  PointDetails,
  Result,
  Settings,
} from '../shared/types';
import { parsePartialJson } from '../shared/partialJson';
import { callStructured, type CallReport } from './llm/harness';
import { corePrompt, deepenPrompt, overviewLevelsPrompt, pointDetailsPrompt } from './prompts';
import { coreSchema, deepenSchema, overviewLevelsSchema, pointDetailsSchema } from './schema';
import { apiKeyFor } from './settings';

const t = (s: unknown) => (typeof s === 'string' ? s.trim() : '');

/** Every requested id exactly once: the schema allows the right ids and count, but not duplicates. */
export function checkIds(ids: string[]) {
  return (data: { points: Array<{ id: string }> }): string[] => {
    const seen = data.points.map((p) => p.id);
    const errors: string[] = [];
    for (const id of ids) {
      const n = seen.filter((x) => x === id).length;
      if (n === 0) errors.push(`points: missing an entry for id "${id}"`);
      if (n > 1) errors.push(`points: id "${id}" appears ${n} times`);
    }
    return errors;
  };
}
const unquote = (s: string) => s.replace(/^["“]|["”]$/g, '');

/** Turn a (possibly partial) core result into a Digest with empty level fields. */
export function coreToDigest(core: Partial<DigestCore>, page: PageInput, partial = false): Digest {
  const points = (core.points ?? [])
    .filter((p) => p && t(p.heading))
    .map((p, i) => ({
      id: `p${i + 1}`,
      heading: t(p.heading).replace(/:$/, ''),
      gist: '',
      summary: t(p.summary),
      detail: '',
      source_quote: unquote(t(p.source_quote)),
    }));
  return {
    title: t(core.title) || (partial ? '' : page.title),
    takeaway: '',
    three_bullets: [],
    overview_short: '',
    overview: t(core.overview),
    points,
    conclusion: t(core.conclusion),
    coverage_note: page.coveragePct < 100 ? `Covers the first ${page.coveragePct}% of the page.` : '',
  };
}

/** Merge levels -3, -2 and the -1 overview into the digest. */
export function mergeOverviewLevels(digest: Digest, levels: OverviewLevels): Digest {
  return {
    ...digest,
    takeaway: t(levels.takeaway),
    three_bullets: (levels.three_bullets ?? []).map(t).filter(Boolean).slice(0, 3),
    overview_short: t(levels.overview_short),
  };
}

/** Merge each point's gist and detail, matching by id; missing ones fall back to heading / summary. */
export function mergePointDetails(digest: Digest, details: PointDetails): Digest {
  const byId = new Map((details.points ?? []).map((p) => [p.id, p]));
  return {
    ...digest,
    points: digest.points.map((p) => {
      const l = byId.get(p.id);
      return { ...p, gist: t(l?.gist) || p.heading, detail: t(l?.detail) || p.summary };
    }),
  };
}

export async function runCore(
  page: PageInput,
  settings: Settings,
  onPartial?: (d: Digest) => void,
  report?: CallReport,
): Promise<Result<Digest>> {
  const { system, user } = corePrompt(page);
  let last = 0;
  const r = await callStructured<DigestCore>({
    apiKey: await apiKeyFor(settings),
    model: settings.model,
    effort: settings.fastFirstView ? 'none' : settings.effort,
    verbosity: settings.fastFirstView ? 'low' : undefined,
    priority: settings.priority,
    system,
    user,
    schemaName: 'easydigest_core',
    report,
    schema: coreSchema(page.wordCount),
    onText: onPartial
      ? (soFar) => {
          const now = Date.now();
          if (now - last < 120) return; // ~8 updates a second is plenty
          last = now;
          const partial = parsePartialJson<Partial<DigestCore>>(soFar);
          if (partial) onPartial(coreToDigest(partial, page, true));
        }
      : undefined,
  });
  return r.ok ? { ok: true, data: coreToDigest(r.data, page) } : r;
}

export function mergeLevels(digest: Digest, levels: LevelsResult): Digest {
  return mergePointDetails(mergeOverviewLevels(digest, levels), levels);
}

export async function runOverviewLevels(
  page: PageInput,
  settings: Settings,
  report?: CallReport,
): Promise<Result<OverviewLevels>> {
  const { system, user } = overviewLevelsPrompt(page);
  return callStructured<OverviewLevels>({
    apiKey: await apiKeyFor(settings),
    model: settings.model,
    effort: settings.effort,
    priority: settings.priority,
    system,
    user,
    schemaName: 'easydigest_overview_levels',
    report,
    schema: overviewLevelsSchema(),
  });
}

export async function runPointDetails(
  page: PageInput,
  digest: Digest,
  settings: Settings,
  report?: CallReport,
): Promise<Result<PointDetails>> {
  const { system, user } = pointDetailsPrompt(page, digest);
  return callStructured<PointDetails>({
    apiKey: await apiKeyFor(settings),
    model: settings.model,
    effort: settings.effort,
    priority: settings.priority,
    system,
    user,
    schemaName: 'easydigest_point_details',
    report,
    schema: pointDetailsSchema(digest.points.map((p) => p.id)),
    check: checkIds(digest.points.map((p) => p.id)),
  });
}

/** Both level calls at once, merged: used to retry, and for cache entries saved before levels finished. */
export async function runLevels(page: PageInput, digest: Digest, settings: Settings): Promise<Result<Digest>> {
  const [o, d] = await Promise.all([runOverviewLevels(page, settings), runPointDetails(page, digest, settings)]);
  if (!o.ok) return o;
  if (!d.ok) return d;
  return { ok: true, data: mergePointDetails(mergeOverviewLevels(digest, o.data), d.data) };
}

export async function runDeepen(
  page: PageInput,
  digest: Digest,
  level: DeepLevel,
  ids: string[],
  settings: Settings,
  report?: CallReport,
): Promise<Result<DeepResult>> {
  const valid = ids.filter((id) => digest.points.some((p) => p.id === id));
  if (!valid.length) return { ok: false, error: { code: 'unknown', message: 'Nothing to expand.' } };
  const { system, shared, user } = deepenPrompt(page, digest, level, valid);
  const r = await callStructured<{ points: DeepResult['points'] }>({
    apiKey: await apiKeyFor(settings),
    model: settings.model,
    effort: settings.effort,
    priority: settings.priority,
    system,
    shared,
    user,
    schemaName: 'easydigest_deeper',
    report,
    schema: deepenSchema(),
    check: checkIds(valid),
  });
  if (!r.ok) return r;
  return {
    ok: true,
    data: {
      level,
      points: r.data.points
        .filter((p) => valid.includes(p.id))
        .map((p) => ({
          id: p.id,
          blocks: (p.blocks ?? []).map((b) => ({ heading: t(b.heading), text: t(b.text) })).filter((b) => b.text),
          figures: (p.figures ?? []).map(t).filter(Boolean),
          quotes: (p.quotes ?? []).map(t).filter(Boolean).map(unquote),
        })),
    },
  };
}
