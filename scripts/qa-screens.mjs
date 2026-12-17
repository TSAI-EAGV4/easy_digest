// Visual QA: screenshots of every overlay state on the fixture article.
//   npm run build:test && node scripts/qa-screens.mjs <outDir>
import { chromium } from '@playwright/test';
import path from 'node:path'; import os from 'node:os'; import fs from 'node:fs';
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const EXT = path.resolve('dist-test');
const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'ed-qa-')), {
  channel: 'chromium', headless: true, viewport: { width: 1440, height: 900 },
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent('serviceworker');
const toggle = () => sw.evaluate(async () => { const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }); return globalThis.easyDigestToggle(t); });
const page = await ctx.newPage();
await page.goto('http://localhost:4317/article.html');
await toggle();
const ov = page.locator('[data-testid="overlay"]');
await page.waitForTimeout(500); await page.screenshot({ path: `${out}/a-loading.png` });
await ov.and(page.locator('[data-status="ready"]')).waitFor({ timeout: 180000 });
await page.locator('[data-testid="hint"] button').click();
const shot = async (n) => { await page.waitForTimeout(350); await page.screenshot({ path: `${out}/${n}.png` }); };
for (let i = 0; i < 3; i++) await page.getByTestId('zoom-out').click();
await shot('b-level-3');
await page.getByTestId('zoom-in').click(); await shot('c-level-2');
await page.getByTestId('zoom-in').click(); await shot('d-level-1');
await page.getByTestId('zoom-in').click();
const p2 = page.getByTestId('point').nth(1);
const box = await p2.boundingBox();
await page.mouse.move(box.x + 100, box.y + 10);
for (let i = 0; i < 2; i++) { await page.keyboard.down('Control'); await page.mouse.wheel(0, -100); await page.keyboard.up('Control'); await page.waitForTimeout(450); }
await page.waitForTimeout(150); await shot('e-point-loading');
await p2.locator('.ed-blocks').waitFor({ timeout: 180000 });
await p2.scrollIntoViewIfNeeded(); await page.mouse.move(box.x + 100, box.y + 10); await shot('f-point-plus2');
await page.getByTestId('zoom-in').click(); await shot('g-level+1');
await page.getByTestId('zoom-out').click();
const p4 = page.getByTestId('point').nth(3); await p4.hover(); await p4.getByTestId('jump').click();
await page.waitForTimeout(900); await shot('h-peek');
await page.getByTestId('back-to-digest').click();
await page.getByTestId('settings-btn').click(); await page.getByText(/models available/).waitFor({ timeout: 30000 }); await shot('i-settings');
await page.getByTestId('settings-btn').click();
await page.emulateMedia({ colorScheme: 'dark' }); await shot('j-dark');
await page.emulateMedia({ colorScheme: 'light' });
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
await sw.evaluate(async () => chrome.storage.local.set({ settings: { model: 'gpt-6-luna', effort: 'medium', apiKeyOverride: 'sk-bad-key-for-qa' } }));
await page.getByTestId('overlay').waitFor({ state: 'detached' });
await page.goto('http://localhost:4317/article.html?v=2');
await toggle(); await ov.and(page.locator('[data-status="error"]')).waitFor({ timeout: 60000 }); await shot('k-error');
await ctx.close();
