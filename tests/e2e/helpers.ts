import { chromium, type BrowserContext, type Page, type Worker } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';

export const FIXTURES = 'http://localhost:4317';
const EXT = path.resolve('dist-test');

export async function launch(): Promise<{ context: BrowserContext; sw: Worker }> {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'easydigest-'));
  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 1440, height: 900 },
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
  let [sw] = context.serviceWorkers();
  if (!sw) sw = await context.waitForEvent('serviceworker');
  return { context, sw };
}

/** Simulate a toolbar click on the page's tab. */
export async function toggle(sw: Worker, page: Page) {
  await page.bringToFront();
  const url = page.url();
  return sw.evaluate(async (u) => {
    const tabs = await chrome.tabs.query({});
    const tab = tabs.find((t) => t.url === u) ?? tabs[0];
    return (globalThis as any).easyDigestToggle(tab);
  }, url);
}

export function overlay(page: Page) {
  return page.locator('[data-testid="overlay"]');
}

/** Number of OpenAI requests made by the background worker (test build counter). */
export async function apiCalls(sw: Worker): Promise<number> {
  return sw.evaluate(() => (globalThis as any).easyDigestStats?.calls ?? 0);
}

export async function setSettings(sw: Worker, patch: Record<string, unknown>) {
  await sw.evaluate(async (p) => {
    const cur = (await chrome.storage.local.get('settings')).settings ?? {};
    await chrome.storage.local.set({ settings: { ...cur, ...p } });
  }, patch);
}
