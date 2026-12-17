// Visual QA: screenshots of every overlay state, plus first-view timing.
//   npm run build:test && node scripts/qa-screens.mjs <outDir> [articleUrl]
// Needs the fixture server for the default URL: node tests/fixtures/server.mjs 4317

import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';

const [out = 'qa-screens', url = 'http://localhost:4317/article.html'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const EXT = path.resolve('dist-test');
const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'ed-qa-')), {
  channel: 'chromium',
  headless: true,
  viewport: { width: 1440, height: 900 },
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
});
let [sw] = ctx.serviceWorkers();
if (!sw) sw = await ctx.waitForEvent('serviceworker');
const toggle = () =>
  sw.evaluate(async () => {
    const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    return globalThis.easyDigestToggle(t);
  });
const status = (page) =>
  page.evaluate(() =>
    document.querySelector('easydigest-root')?.shadowRoot?.querySelector('[data-testid="overlay"]')?.getAttribute('data-status'),
  );

const page = await ctx.newPage();
const shot = async (n) => {
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${out}/${n}.png` });
};

// --- Timing + streaming ---
await page.goto(url, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1500);
const t0 = Date.now();
await toggle();
let firstContent = 0;
let streamedShot = false;
for (;;) {
  const s = await status(page);
  if (s === 'streaming' && !firstContent) firstContent = Date.now() - t0;
  if (s === 'streaming' && !streamedShot && (await page.getByTestId('point').count()) >= 2) {
    await page.screenshot({ path: `${out}/a-streaming.png` });
    streamedShot = true;
  }
  if (s === 'ready' || s === 'error') break;
  await page.waitForTimeout(100);
}
const ready = Date.now() - t0;
await page.getByTestId('levels-pending').waitFor({ state: 'detached', timeout: 120_000 });
const allLevels = Date.now() - t0;
console.log(
  `first content ${(firstContent / 1000).toFixed(1)}s · default view complete ${(ready / 1000).toFixed(1)}s · all levels ${(allLevels / 1000).toFixed(1)}s`,
);

// --- Zoom affordances ---
const body = page.getByTestId('body');
const bb = await body.boundingBox();
const overview = page.getByTestId('overview');
await overview.hover();
await shot('b-hover-article');
await page.keyboard.down('Control');
await shot('c-ctrl-article');
await page.keyboard.up('Control');
const p2 = page.getByTestId('point').nth(1);
await p2.hover();
await shot('d-hover-point');
await page.keyboard.down('Control');
await shot('e-ctrl-point');
await page.keyboard.up('Control');
await p2.getByTestId('point-zoom-in').click();
await shot('f-point-plus1');

// --- Resize: mid-drag, then the wider panel ---
{
  await page.getByTestId('panel').evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  const h = await page.getByTestId('resize').boundingBox();
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
  await shot('f2-resize-hover');
  await page.mouse.down();
  await page.mouse.move(h.x - 220, h.y + h.height / 2, { steps: 6 });
  await shot('f3-resize-drag');
  await page.mouse.up();
  await shot('f4-resized');
  await page.getByTestId('resize').dblclick();
}

// --- Levels ---
for (let i = 0; i < 3; i++) await page.getByTestId('zoom-out').click();
await page.mouse.move(bb.x + 40, bb.y + 200);
await shot('g-level-3');
await page.getByTestId('zoom-in').click();
await shot('h-level-2');

// --- Theme: setting and dark auto-detect ---
await page.getByTestId('zoom-in').click();
await page.getByTestId('zoom-in').click();
await page.getByTestId('settings-btn').click();
await page.getByTestId('theme-dark').click();
await shot('i-settings-dark-preview');
await page.getByTestId('theme-auto').click();
await page.getByTestId('settings-btn').click();
await page.keyboard.press('Escape');
await page.waitForTimeout(400);

const dark = await ctx.newPage();
await dark.goto(url.replace(/[^/]*$/, 'dark.html'));
await dark.bringToFront();
await toggle();
await dark.waitForTimeout(800);
await dark.screenshot({ path: `${out}/j-dark-page-auto.png` });
await ctx.close();
