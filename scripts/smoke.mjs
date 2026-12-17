// Quick manual check: opens a URL with the test build, opens the overlay, saves screenshots.
//   node scripts/smoke.mjs <url> <outPrefix>
import { chromium } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';

const [url = 'http://localhost:4317/article.html', out = '/tmp/ed-smoke'] = process.argv.slice(2);
const EXT = path.resolve('dist-test');
const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'ed-')), {
  channel: 'chromium', headless: true, viewport: { width: 1440, height: 900 },
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
});
let [sw] = ctx.serviceWorkers();
if (!sw) sw = await ctx.waitForEvent('serviceworker');
const page = await ctx.newPage();
page.on('console', (m) => m.type() === 'error' && console.log('page error:', m.text()));
await page.goto(url, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1500);
const t0 = Date.now();
console.log('toggle:', await sw.evaluate(async (u) => {
  const tabs = await chrome.tabs.query({});
  return globalThis.easyDigestToggle(tabs.find((t) => t.url === u) ?? tabs[0]);
}, page.url()));
await page.locator('[data-testid="overlay"]').waitFor();
await page.screenshot({ path: `${out}-loading.png` });
await page.locator('[data-testid="overlay"][data-status="ready"], [data-testid="overlay"][data-status="error"], [data-testid="overlay"][data-status="short"]').waitFor({ timeout: 200000 });
console.log('status:', await page.locator('[data-testid="overlay"]').getAttribute('data-status'), `${((Date.now() - t0) / 1000).toFixed(1)}s`);
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}-ready.png` });
await ctx.close();
