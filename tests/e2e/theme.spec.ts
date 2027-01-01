// Theme: matches the page by default; the setting overrides it. No OpenAI calls.

import { expect, test } from '@playwright/test';
import { apiCalls, FIXTURES, launch, overlay, setSettings, toggle } from './helpers';

test('overlay follows the page theme, and the theme setting overrides it', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();

  // Dark page → dark overlay. Light page → light overlay. (Both are short pages: no digest.)
  await page.goto(`${FIXTURES}/dark.html`);
  await toggle(sw, page);
  const ov = overlay(page);
  await expect(ov).toHaveAttribute('data-status', 'short');
  await expect(ov).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('Escape');
  await expect(ov).toHaveCount(0);

  await page.goto(`${FIXTURES}/short.html`);
  await toggle(sw, page);
  await expect(ov).toHaveAttribute('data-theme', 'light');

  // Choosing Dark previews at once, and stays after saving.
  await page.getByTestId('settings-btn').click();
  await page.getByTestId('theme-dark').click();
  await expect(ov).toHaveAttribute('data-theme', 'dark');
  await page.getByTestId('save-settings').click();
  await page.keyboard.press('Escape');
  await toggle(sw, page);
  await expect(ov).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('Escape');

  // Light forces light even on a dark page.
  await setSettings(sw, { theme: 'light' });
  await page.goto(`${FIXTURES}/dark.html`);
  await toggle(sw, page);
  await expect(ov).toHaveAttribute('data-theme', 'light');

  expect(await apiCalls(sw)).toBe(0);
  await context.close();
});

test('Account and model settings matches the article theme in the side panel', async () => {
  const { context, sw } = await launch();
  try {
    const article = await context.newPage();
    await article.goto(`${FIXTURES}/short.html`);
    await toggle(sw, article);
    await expect(overlay(article)).toHaveAttribute('data-theme', 'light');

    const settings = await context.newPage();
    await settings.emulateMedia({ colorScheme: 'dark' });
    await settings.goto(new URL('options.html', sw.url()).href);
    const body = settings.locator('body');
    await expect(body).toHaveClass(/\bis-dark\b/);

    // Headless Chromium cannot render the browser side panel. Supply its context
    // for this document while using real messaging with the article tab.
    await sw.evaluate(async (url) => {
      const [tab] = await chrome.tabs.query({ url });
      const getContexts = chrome.runtime.getContexts.bind(chrome.runtime);
      chrome.runtime.getContexts = async (filter) => {
        if (!filter.contextTypes?.includes('SIDE_PANEL')) return getContexts(filter);
        return [{
          contextId: 'test-side-panel', contextType: 'SIDE_PANEL',
          documentId: filter.documentIds?.[0], tabId: tab.id!,
          windowId: tab.windowId, frameId: 0, incognito: false,
        }];
      };
    }, article.url());
    await settings.reload();
    await expect(settings.getByTestId('theme-auto')).toBeVisible();
    await expect(body).not.toHaveClass(/\bis-dark\b/);
    await settings.getByTestId('theme-dark').click();
    await expect(body).toHaveClass(/\bis-dark\b/);
    await settings.getByTestId('theme-auto').click();
    await expect(body).not.toHaveClass(/\bis-dark\b/);

    await article.goto(`${FIXTURES}/dark.html`);
    await toggle(sw, article);
    await expect(overlay(article)).toHaveAttribute('data-theme', 'dark');
    await settings.emulateMedia({ colorScheme: 'light' });
    await settings.reload();
    await expect(body).toHaveClass(/\bis-dark\b/);
    expect(await apiCalls(sw)).toBe(0);
  } finally {
    await context.close();
  }
});
