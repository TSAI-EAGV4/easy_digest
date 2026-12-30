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
  return sw.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    return (globalThis as any).easyDigestToggle(tab);
  });
}

export async function activeBadge(sw: Worker): Promise<string> {
  return sw.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    return chrome.action.getBadgeText({ tabId: tab.id });
  });
}

export function overlay(page: Page) {
  return page.locator('[data-testid="overlay"]');
}

/** Number of OpenAI requests made by the background worker (test build counter). */
export async function apiCalls(sw: Worker): Promise<number> {
  return sw.evaluate(() => (globalThis as any).easyDigestStats?.calls ?? 0);
}

export async function setSettings(sw: Worker, patch: Record<string, unknown>) {
  await sw.evaluate((p) => (globalThis as any).easyDigestSaveSettings(p), patch);
}

/** The tools the agent used, in order, as Behind the scenes shows them. Ends on the Answer view. */
export async function toolsRun(page: Page): Promise<string[]> {
  await page.getByTestId('view-behind').click();
  const names = await page.locator('[data-testid="tool-call"], [data-testid="final-answer"]').locator('header code').allInnerTexts();
  await page.getByTestId('view-answer').click();
  return names;
}
