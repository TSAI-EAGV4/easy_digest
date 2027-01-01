// Stream the default Digest, and generate other zoom levels when requested.

import type {
  DeepResult,
  Digest,
  DigestCore,
  DigestLevelOutput,
  DigestZoom,
  PageInput,
  Result,
  Settings,
} from '../shared/types';
import { parsePartialJson } from '../shared/partialJson';
import { callStructured, type CallReport } from './llm/harness';
import { corePrompt, deepenPrompt, zoomPrompt } from './prompts';
import { coreSchema, deepenSchema, zoomSchema } from './schema';
import { modelAccessFor } from './settings';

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

export async function runCore(
  page: PageInput,
  settings: Settings,
  onPartial?: (d: Digest) => void,
  report?: CallReport,
): Promise<Result<Digest>> {
  const { system, user } = corePrompt(page);
  let last = 0;
  const r = await callStructured<DigestCore>({
    ...await modelAccessFor(settings),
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

export async function runZoom(
  page: PageInput,
  digest: Digest,
  level: DigestZoom,
  settings: Settings,
  report?: CallReport,
): Promise<Result<DigestLevelOutput>> {
  const { system, user } = zoomPrompt(page, digest, level);
  const ids = digest.points.map((p) => p.id);
  const options = {
    ...await modelAccessFor(settings),
    model: settings.model,
    effort: settings.effort,
    priority: settings.priority,
    system,
    user,
    report,
    schema: zoomSchema(level, ids),
  };
  if (level === -2) {
    const r = await callStructured<{ three_bullets: string[] }>({
      ...options,
      schemaName: 'easydigest_bullets',
    });
    return r.ok ? { ok: true, data: { level, three_bullets: r.data.three_bullets.map(t) } } : r;
  }
  if (level === -1) {
    const r = await callStructured<{ overview_short: string; points: Array<{ id: string; gist: string }> }>({
      ...options,
      schemaName: 'easydigest_outline',
      check: checkIds(ids),
    });
    return r.ok ? { ok: true, data: {
      level,
      overview_short: t(r.data.overview_short) || digest.overview,
      points: r.data.points.map(({ id, gist }) => ({ id, gist: t(gist) })),
    } } : r;
  }
  const r = await callStructured<{ points: Array<{ id: string; detail: string }> }>({
    ...options,
    schemaName: 'easydigest_explained',
    check: checkIds(ids),
  });
  return r.ok ? { ok: true, data: {
    level,
    points: r.data.points.map(({ id, detail }) => ({ id, detail: t(detail) })),
  } } : r;
}

export async function runDeepen(
  page: PageInput,
  digest: Digest,
  level: 2,
  ids: string[],
  settings: Settings,
  report?: CallReport,
): Promise<Result<DeepResult>> {
  const valid = ids.filter((id) => digest.points.some((p) => p.id === id));
  if (!valid.length) return { ok: false, error: { code: 'unknown', message: 'Nothing to expand.' } };
  const { system, shared, user } = deepenPrompt(page, digest, valid);
  const r = await callStructured<{ points: DeepResult['points'] }>({
    ...await modelAccessFor(settings),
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
