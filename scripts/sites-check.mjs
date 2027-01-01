// Real-site check (SPEC §13): digests several live pages with the test build and
// reports time to first content and to the full default view, the theme it chose, point count, how many sources can be located, and whether the
// default format holds. Saves screenshots for visual review.
//
//   npm run build:test && [PRIORITY=1] node scripts/sites-check.mjs <outDir> [url ...]

import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';

const DEFAULT_SITES = [
  'https://en.wikipedia.org/wiki/Sourdough',
  'https://paulgraham.com/greatwork.html',
  'https://martinfowler.com/articles/microservices.html',
  'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching',
  'https://www.anthropic.com/engineering/building-effective-agents',
  'https://lilianweng.github.io/posts/2023-06-23-agent/',
  'https://github.blog/engineering/', // dark page
  'https://arxiv.org/pdf/1706.03762', // PDF
  'https://www.youtube.com/watch?v=aircAruvnKk', // video transcript
];

const [outDir = 'site-check', ...urls] = process.argv.slice(2);
const sites = urls.length ? urls : DEFAULT_SITES;
fs.mkdirSync(outDir, { recursive: true });

const EXT = path.resolve('dist-test');
const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'ed-sites-')), {
  channel: 'chromium',
  headless: true,
  viewport: { width: 1440, height: 900 },
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
});
let [sw] = ctx.serviceWorkers();
if (!sw) sw = await ctx.waitForEvent('serviceworker');
// PRIORITY=1 measures with OpenAI priority processing on (billed at a higher rate).
if (process.env.PRIORITY === '1') {
  await sw.evaluate(() => chrome.storage.local.set({ settings: { priority: true } }));
}

async function check(url, i) {
  const name = `${i + 1}-${new URL(url).hostname.replace(/^www\./, '').split('.')[0]}`;
  const page = await ctx.newPage();
  const row = { site: name, url };
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.waitForTimeout(2500);
    await page.bringToFront();
    const t0 = Date.now();
    // Target this page's own tab: three sites run at once, so "the active tab" would race.
    await sw.evaluate(async (href) => {
      const tabs = await chrome.tabs.query({});
      const tab = tabs.find((t) => t.url === href) ?? tabs.find((t) => t.active);
      return globalThis.easyDigestToggle(tab);
    }, page.url());
    const ov = page.locator('[data-testid="overlay"]');
    await ov.waitFor({ timeout: 10_000 });
    const statusIs = (want) =>
      page.waitForFunction(
        (want) => {
          const s = document.querySelector('easydigest-root')?.shadowRoot?.querySelector('[data-testid="overlay"]')?.getAttribute('data-status');
          return s && want.includes(s);
        },
        want,
        { timeout: 200_000 },
      );
    await statusIs(['streaming', 'ready', 'error', 'short', 'empty']);
    row.firstS = +((Date.now() - t0) / 1000).toFixed(1);
    await statusIs(['ready', 'error', 'short', 'empty']);
    row.readyS = +((Date.now() - t0) / 1000).toFixed(1);
    row.theme = await ov.getAttribute('data-theme');
    row.status = await ov.getAttribute('data-status');
    if (row.status !== 'ready') {
      row.note = (await page.getByTestId('notice').innerText().catch(() => '')).replace(/\s+/g, ' ');
      await page.screenshot({ path: `${outDir}/${name}-status.png` });
      return row;
    }
    const points = page.getByTestId('point');
    row.points = await points.count();
    await page.waitForTimeout(300);
    row.located = await page.getByTestId('jump').evaluateAll((els) => els.filter((e) => !e.disabled).length);
    const lines = await points.evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ')));
    row.formatOk =
      lines.every((l, k) => new RegExp(`^${k + 1} .+?: .+`).test(l)) &&
      (await page.getByTestId('conclusion').count()) === 1;
    row.readingTime = await page.getByTestId('reading-time').innerText();
    await page.screenshot({ path: `${outDir}/${name}-level0.png` });
    // Time each requested zoom level from the moment it is selected.
    const bulletsStart = Date.now();
    await page.getByRole('button', { name: /^Level -2 ·/ }).click();
    await page.getByTestId('bullets').waitFor({ timeout: 200_000 });
    row.bulletsS = +((Date.now() - bulletsStart) / 1000).toFixed(1);
    const outlineStart = Date.now();
    await page.getByTestId('zoom-in').click();
    await page.getByTestId('point-gist').first().waitFor({ timeout: 200_000 });
    row.outlineS = +((Date.now() - outlineStart) / 1000).toFixed(1);
    return row;
  } catch (e) {
    row.status = 'failed';
    row.note = String(e.message).split('\n')[0];
    await page.screenshot({ path: `${outDir}/${name}-failed.png` }).catch(() => {});
    return row;
  }
}

// Three at a time keeps it quick without hammering the API.
const results = [];
for (let i = 0; i < sites.length; i += 3) {
  results.push(...(await Promise.all(sites.slice(i, i + 3).map((u, k) => check(u, i + k)))));
}
console.table(results.map(({ url, ...r }) => r));
fs.writeFileSync(`${outDir}/results.json`, JSON.stringify(results, null, 2));
await ctx.close();
