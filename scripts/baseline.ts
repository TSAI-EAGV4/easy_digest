// Baseline task set: runs EasyDigest's real model calls on a fixed set of pages with
// two models and records success, valid-JSON rate, latency and cost.
//
//   npm run baseline                     # gpt-6-luna, gpt-5.4-mini, claude-haiku-5-5 → RESULTS.md
//   npm run baseline -- --models a,b     # any two (or more) models
//
// Uses the same prompts, schemas, validation and one-retry repair as the extension
// (src/background/digest.ts), with the extension's default settings: the default view
// with no reasoning and low verbosity, everything else at the default reasoning effort.
// Page text is extracted in Chromium with the extension's own extractor.

import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { runCore, runDeepen, runOverviewLevels, runPointDetails } from '../src/background/digest';
import { newReport, type CallReport } from '../src/background/llm/harness';
import { pointRange } from '../src/background/schema';
import { DEFAULT_SETTINGS, isClaude, type Digest, type PageInput, type Settings } from '../src/shared/types';
import { normalizeForMatch } from '../src/shared/util';

/**
 * Standard-tier prices in USD per 1M tokens (Dec 2026):
 * OpenAI https://developers.openai.com/api/docs/pricing, Anthropic https://platform.claude.com/docs/en/about-claude/pricing
 */
const PRICES: Record<string, { input: number; cached: number; output: number }> = {
  'gpt-6-luna': { input: 0.1, cached: 0.01, output: 0.5 },
  'gpt-5.4-mini': { input: 0.75, cached: 0.075, output: 4.5 },
  'claude-haiku-5-5': { input: 0.1, cached: 0.01, output: 0.5 },
};

const PAGES = [
  'tests/fixtures/article.html',
  'https://en.wikipedia.org/wiki/Sourdough',
  'https://paulgraham.com/greatwork.html',
  'https://martinfowler.com/articles/microservices.html',
  'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching',
  'https://www.anthropic.com/engineering/building-effective-agents',
  'https://lilianweng.github.io/posts/2023-06-23-agent/',
];

type TaskName = 'default view' | 'zoom-out levels' | 'point details' | 'deepen +2';

interface Row {
  model: string;
  page: string;
  task: TaskName;
  success: boolean;
  firstValid: boolean;
  validAfterRetry: boolean;
  repaired: boolean;
  requests: number;
  ms: number;
  firstTextMs?: number;
  input: number;
  cached: number;
  output: number;
  cost: number;
  note: string;
}

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const MODELS = (arg('--models') ?? 'gpt-6-luna,gpt-5.4-mini,claude-haiku-5-5').split(',');
const OUT = arg('--out') ?? 'RESULTS.md';

/** OPENAI_API_KEY or ANTHROPIC_API_KEY, from the environment or .env, for this model. */
function apiKey(model: string): string {
  const name = isClaude(model) ? 'ANTHROPIC_API_KEY' : 'OPENAI_API_KEY';
  if (process.env[name]) return process.env[name]!;
  const env = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
  return env.match(new RegExp(`^${name}=(.*)$`, 'm'))?.[1].trim() ?? '';
}

function cost(model: string, r: CallReport): number {
  const p = PRICES[model];
  if (!p) return NaN;
  const u = r.usage;
  return ((u.input - u.cached + 0.25 * u.written) * p.input + u.cached * p.cached + u.output * p.output) / 1e6;
}

async function extractAll(): Promise<PageInput[]> {
  const bundle = await build({
    entryPoints: ['src/content/extract.ts'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'EasyDigestExtract',
  });
  const script = bundle.outputFiles[0].text;
  const browser = await chromium.launch();
  // Some sites' Content Security Policy blocks injected scripts; the extension's
  // content script is exempt, so this stand-in context is too.
  const context = await browser.newContext({ bypassCSP: true });
  const pages: PageInput[] = [];
  for (const src of PAGES) {
    const page = await context.newPage();
    const url = src.startsWith('http') ? src : `file://${path.resolve(src)}`;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.waitForTimeout(1500);
    await page.addScriptTag({ content: script });
    const input: PageInput = await page.evaluate(() => (window as any).EasyDigestExtract.extractPage(document));
    if (!src.startsWith('http')) input.url = `fixture:${path.basename(src)}`;
    pages.push(input);
    await page.close();
  }
  await browser.close();
  return pages;
}

/** Share of source quotes that can be found in the page text: jump to source needs them. */
function quotesFound(page: PageInput, d: Digest): number {
  const text = normalizeForMatch(page.text);
  const found = d.points.filter((p) => p.source_quote && text.includes(normalizeForMatch(p.source_quote))).length;
  return d.points.length ? found / d.points.length : 0;
}

async function runPage(model: string, page: PageInput, settings: Settings): Promise<Row[]> {
  const rows: Row[] = [];
  const short = page.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 48);
  const row = (task: TaskName, r: CallReport, ms: number, ok: boolean, note = '', firstTextMs?: number): Row => ({
    model,
    page: short,
    task,
    success: ok,
    firstValid: r.firstValid,
    validAfterRetry: r.valid,
    repaired: r.repaired,
    requests: r.requests,
    ms,
    firstTextMs,
    ...r.usage,
    cost: cost(model, r),
    note,
  });

  // 1. Default view (streamed).
  let rep = newReport();
  let t0 = performance.now();
  let first: number | undefined;
  const core = await runCore(page, settings, () => (first ??= performance.now() - t0), rep);
  const coreMs = performance.now() - t0;
  if (!core.ok) {
    rows.push(row('default view', rep, coreMs, false, core.error.message, first));
    return rows; // the other tasks build on it
  }
  const { min, max } = pointRange(page.wordCount);
  const n = core.data.points.length;
  const qf = quotesFound(page, core.data);
  const coreOk = n >= min && n <= max && qf >= 0.8;
  rows.push(
    row('default view', rep, coreMs, coreOk, `${n} points, ${Math.round(qf * 100)}% quotes found`, first),
  );

  // 2 + 3. Levels, as the extension runs them: zoom-out in parallel, point details after.
  const o = newReport();
  const d = newReport();
  t0 = performance.now();
  const [ov, pd] = await Promise.all([
    runOverviewLevels(page, settings, o).then((r) => ({ r, ms: performance.now() - t0 })),
    runPointDetails(page, core.data, settings, d).then((r) => ({ r, ms: performance.now() - t0 })),
  ]);
  rows.push(row('zoom-out levels', o, ov.ms, ov.r.ok, ov.r.ok ? '' : ov.r.error.message));
  rows.push(row('point details', d, pd.ms, pd.r.ok, pd.r.ok ? '' : pd.r.error.message));

  // 4. Deepen the first two points to +2.
  rep = newReport();
  t0 = performance.now();
  const ids = core.data.points.slice(0, 2).map((p) => p.id);
  const deep = await runDeepen(page, core.data, 2, ids, settings, rep);
  const deepOk = deep.ok && deep.data.points.length === ids.length && deep.data.points.every((p) => p.blocks.length >= 2);
  rows.push(row('deepen +2', rep, performance.now() - t0, deepOk, deep.ok ? '' : deep.error.message));
  return rows;
}

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–');
const sec = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const usd = (n: number) => (Number.isFinite(n) ? `$${n.toFixed(4)}` : 'n/a');
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN;
};

function summarise(rows: Row[]) {
  return {
    tasks: rows.length,
    success: rows.filter((r) => r.success).length,
    firstValid: rows.filter((r) => r.firstValid).length,
    validAfterRetry: rows.filter((r) => r.validAfterRetry).length,
    repaired: rows.filter((r) => r.repaired).length,
    medianMs: median(rows.map((r) => r.ms)),
    cost: rows.reduce((a, r) => a + r.cost, 0),
  };
}

function report(rows: Row[], pages: PageInput[], startedAt: Date): string {
  const lines: string[] = [];
  const L = (s = '') => lines.push(s);
  L('# EasyDigest baseline results');
  L();
  L(`Run on ${startedAt.toISOString().slice(0, 10)} with \`npm run baseline\` (scripts/baseline.ts).`);
  L(`${pages.length} pages × 4 tasks per model (models: ${MODELS.join(', ')}), using the extension's own prompts, schemas, validation and`);
  L(`one-retry repair, with its default settings (default view: no reasoning, low verbosity; other calls: ${DEFAULT_SETTINGS.effort} effort).`);
  L();
  L('## Summary');
  L();
  L('| Model | Tasks | Success | Valid JSON (first reply) | Valid JSON (after ≤1 retry) | Retries used | Median latency | Default view: first text / done (median) | Cost (all tasks) | Cost per page |');
  L('|---|---|---|---|---|---|---|---|---|---|');
  for (const m of MODELS) {
    const rs = rows.filter((r) => r.model === m);
    const s = summarise(rs);
    const dv = rs.filter((r) => r.task === 'default view');
    const firstText = median(dv.map((r) => r.firstTextMs ?? NaN).filter(Number.isFinite));
    L(
      `| \`${m}\` | ${s.tasks} | ${s.success}/${s.tasks} (${pct(s.success, s.tasks)}) | ${pct(s.firstValid, s.tasks)} | ${pct(s.validAfterRetry, s.tasks)} | ${s.repaired} | ${sec(s.medianMs)} | ${sec(firstText)} / ${sec(median(dv.map((r) => r.ms)))} | ${usd(s.cost)} | ${usd(s.cost / pages.length)} |`,
    );
  }
  L();
  L('**Success** means the call returned a reply that passed schema validation (after at most one retry) and the');
  L('task check passed: the default view has the expected number of points for the page length and at least 80% of');
  L('its source quotes are found verbatim on the page; deepen returns every requested point with at least 2 blocks.');
  L('**Valid JSON** means the reply parsed and matched the JSON schema (types, required fields, no extra fields,');
  L('array sizes, enums, no empty strings, every point id exactly once). **Cost** uses standard-tier prices per');
  L('1M tokens (input / cached input / output; reasoning tokens count as output):');
  for (const m of MODELS) {
    const p = PRICES[m];
    L(`- \`${m}\`: ${p ? `$${p.input} / $${p.cached} / $${p.output}` : 'not in the price table'}`);
  }
  L('- Sources: https://developers.openai.com/api/docs/pricing, https://platform.claude.com/docs/en/about-claude/pricing');
  L();
  L('## By task');
  L();
  L('| Model | Task | Success | Valid JSON (first reply) | Median latency | Mean tokens in / out | Cost |');
  L('|---|---|---|---|---|---|---|');
  const tasks: TaskName[] = ['default view', 'zoom-out levels', 'point details', 'deepen +2'];
  for (const m of MODELS) {
    for (const t of tasks) {
      const rs = rows.filter((r) => r.model === m && r.task === t);
      if (!rs.length) continue;
      const s = summarise(rs);
      const inTok = Math.round(rs.reduce((a, r) => a + r.input, 0) / rs.length);
      const outTok = Math.round(rs.reduce((a, r) => a + r.output, 0) / rs.length);
      L(`| \`${m}\` | ${t} | ${s.success}/${s.tasks} | ${pct(s.firstValid, s.tasks)} | ${sec(s.medianMs)} | ${inTok} / ${outTok} | ${usd(s.cost)} |`);
    }
  }
  L();
  L('Every single task (page, tokens, notes) is in `bench/baseline-results.json`.');
  L();
  L('## Pages');
  L();
  for (const p of pages) L(`- ${p.url.startsWith('fixture:') ? `\`${p.url}\` (local test article)` : p.url} — ${p.wordCount} words`);
  L();
  return lines.join('\n');
}

async function main() {
  const startedAt = new Date();
  console.log('Extracting pages…');
  const pages = await extractAll();
  const rows: Row[] = [];
  for (const model of MODELS) {
    const key = apiKey(model);
    if (!key) throw new Error(`No API key for ${model}: set ${isClaude(model) ? 'ANTHROPIC_API_KEY' : 'OPENAI_API_KEY'} in .env.`);
    const settings: Settings = { ...DEFAULT_SETTINGS, model, apiKeyOverride: key };
    console.log(`Running ${model} on ${pages.length} pages…`);
    // Three pages at a time keeps it quick without hammering the API.
    for (let i = 0; i < pages.length; i += 3) {
      const batch = await Promise.all(pages.slice(i, i + 3).map((p) => runPage(model, p, settings)));
      for (const rs of batch) {
        rows.push(...rs);
        for (const r of rs) console.log(`  ${r.success ? '✓' : '✗'} ${r.page} · ${r.task} · ${sec(r.ms)} ${r.note}`);
      }
    }
  }
  fs.writeFileSync(OUT, report(rows, pages, startedAt));
  fs.mkdirSync('bench', { recursive: true });
  fs.writeFileSync('bench/baseline-results.json', JSON.stringify({ startedAt, models: MODELS, prices: PRICES, rows }, null, 2));
  console.log(`\nWrote ${OUT} and bench/baseline-results.json`);
  console.log(report(rows, pages, startedAt).split('## By task')[0]);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
