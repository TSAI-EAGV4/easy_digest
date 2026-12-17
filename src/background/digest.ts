// The model calls (SPEC §10):
//   core   — level 0 only, streamed so the overlay fills in as the model writes
//   levels — -3, -2, -1 and +1 for the same points, run in the background
//   deepen — +2 / +3, only for the points someone zooms into
//
// Splitting the old single call this way cut time-to-first-view by more than half:
// the first call writes ~3x fewer tokens, and the later calls reuse the same page
// prefix, which OpenAI's prompt cache makes cheaper.

import type {
  DeepLevel,
  DeepResult,
  Digest,
  DigestCore,
  LevelsResult,
  PageInput,
  Result,
  Settings,
} from '../shared/types';
import { parsePartialJson } from '../shared/partialJson';
import { callStructured } from './openai';
import { corePrompt, deepenPrompt, levelsPrompt } from './prompts';
import { coreSchema, deepenSchema, levelsSchema } from './schema';
import { apiKeyFor } from './settings';

const t = (s: unknown) => (typeof s === 'string' ? s.trim() : '');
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

/** Merge the levels call into the digest, matching points by id. */
export function mergeLevels(digest: Digest, levels: LevelsResult): Digest {
  const byId = new Map((levels.points ?? []).map((p) => [p.id, p]));
  return {
    ...digest,
    takeaway: t(levels.takeaway),
    three_bullets: (levels.three_bullets ?? []).map(t).filter(Boolean).slice(0, 3),
    overview_short: t(levels.overview_short),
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
): Promise<Result<Digest>> {
  const { system, user } = corePrompt(page);
  let last = 0;
  const r = await callStructured<DigestCore>({
    apiKey: apiKeyFor(settings),
    model: settings.model,
    effort: settings.fastFirstView ? 'low' : settings.effort,
    system,
    user,
    schemaName: 'easydigest_core',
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

export async function runLevels(page: PageInput, digest: Digest, settings: Settings): Promise<Result<Digest>> {
  const { system, user } = levelsPrompt(page, digest);
  const r = await callStructured<LevelsResult>({
    apiKey: apiKeyFor(settings),
    model: settings.model,
    effort: settings.effort,
    system,
    user,
    schemaName: 'easydigest_levels',
    schema: levelsSchema(digest.points.map((p) => p.id)),
  });
  return r.ok ? { ok: true, data: mergeLevels(digest, r.data) } : r;
}

export async function runDeepen(
  page: PageInput,
  digest: Digest,
  level: DeepLevel,
  ids: string[],
  settings: Settings,
): Promise<Result<DeepResult>> {
  const valid = ids.filter((id) => digest.points.some((p) => p.id === id));
  if (!valid.length) return { ok: false, error: { code: 'unknown', message: 'Nothing to expand.' } };
  const { system, user } = deepenPrompt(page, digest, level, valid);
  const r = await callStructured<{ points: DeepResult['points'] }>({
    apiKey: apiKeyFor(settings),
    model: settings.model,
    effort: settings.effort,
    system,
    user,
    schemaName: `easydigest_level_${level}`,
    schema: deepenSchema(valid),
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
