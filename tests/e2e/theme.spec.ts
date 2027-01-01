// Theme: matches the page by default; the setting overrides it. No OpenAI calls.

import { expect, test } from '@playwright/test';
import type { Worker } from '@playwright/test';
import { apiCalls, FIXTURES, launch, overlay, setSettings, toggle } from './helpers';

const savedTheme = (sw: Worker) => sw.evaluate(async () => {
  const { settings } = await chrome.storage.local.get<{ settings?: { theme: string } }>('settings');
  return settings?.theme;
});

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

  // Choosing Dark previews and saves before returning to the reading view.
  await page.getByTestId('settings-btn').click();
  const embedded = page.frameLocator('[data-testid="setup-frame"]');
  await embedded.getByText('Advanced settings', { exact: true }).click();
  await embedded.getByTestId('theme-dark').click();
  await expect(ov).toHaveAttribute('data-theme', 'dark');
  await expect.poll(() => savedTheme(sw)).toBe('dark');
  await page.getByRole('button', { name: 'Return to Digest', exact: true }).click();
  await expect(page.getByTestId('setup-frame')).toHaveCount(0);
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
    await expect(body).not.toHaveClass(/\bis-side-panel\b/);
    await expect(settings.locator('.ed-options-wordmark')).toBeVisible();

    // Exercise the manifest's panel document while keeping the article active.
    const panelPath = await sw.evaluate(() => chrome.sidePanel.getOptions({}));
    await article.bringToFront();
    await settings.goto(new URL(panelPath.path!, sw.url()).href);
    await settings.getByText('Advanced settings', { exact: true }).click();
    await expect(settings.getByTestId('theme-auto')).toBeVisible();
    await expect(body).toHaveClass(/\bis-side-panel\b/);
    await expect(body).not.toHaveClass(/\bis-dark\b/);
    await expect(settings.locator('.ed-options-wordmark')).toBeHidden();
    await expect(settings.getByRole('link', { name: 'Privacy policy' })).toBeVisible();
    expect(await settings.evaluate(() => chrome.runtime.sendMessage({ type: 'accountStatus' }))).toMatchObject({ ok: true });
    await settings.getByTestId('theme-dark').click();
    await expect(body).toHaveClass(/\bis-dark\b/);
    await settings.getByTestId('theme-auto').click();
    await expect(body).not.toHaveClass(/\bis-dark\b/);

    await expect.poll(() => savedTheme(sw)).toBe('auto');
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
