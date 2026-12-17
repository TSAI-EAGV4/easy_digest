// End-to-end: error states, short pages, restricted pages and settings.

import { expect, test } from '@playwright/test';
import { activeBadge, apiCalls, FIXTURES, launch, overlay, setSettings, toggle } from './helpers';

test('invalid key shows "rejected" with a settings button, then recovers', async () => {
  const { context, sw } = await launch();
  await setSettings(sw, { apiKeyOverride: 'sk-invalid-easydigest-test-key' });
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.html`);
  await toggle(sw, page);
  const ov = overlay(page);
  await expect(ov).toHaveAttribute('data-status', 'error', { timeout: 60_000 });
  await expect(page.getByTestId('notice')).toContainText('rejected');
  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('settings')).toBeVisible();
  // Clearing the override falls back to the key built in from .env.
  await page.getByTestId('key-input').fill('');
  await page.getByTestId('save-settings').click();
  await expect(page.getByText('Saved')).toBeVisible();
  await context.close();
});

test('unknown model shows a clear message', async () => {
  const { context, sw } = await launch();
  await setSettings(sw, { model: 'gpt-does-not-exist-easydigest' });
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.html`);
  await toggle(sw, page);
  await expect(overlay(page)).toHaveAttribute('data-status', 'error', { timeout: 60_000 });
  await expect(page.getByTestId('notice')).toContainText("isn't available");
  await expect(page.getByTestId('notice')).toContainText('gpt-does-not-exist-easydigest');
  await context.close();
});

test('short pages ask before digesting; restricted pages get a badge', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/short.html`);
  await toggle(sw, page);
  await expect(overlay(page)).toHaveAttribute('data-status', 'short');
  await expect(page.getByTestId('notice')).toContainText('already short');
  await expect(page.getByTestId('digest-anyway')).toBeVisible();
  expect(await apiCalls(sw)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(overlay(page)).toHaveCount(0);

  const chromePage = await context.newPage();
  await chromePage.goto('chrome://version');
  expect(await toggle(sw, chromePage)).toBe('restricted');
  expect(await activeBadge(sw)).toBe('!');
  await context.close();
});

test('settings: model list from the API, effort and save', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  const extId = new URL(sw.url()).host;
  await page.goto(`chrome-extension://${extId}/options.html`);
  const select = page.getByTestId('model-select');
  await expect(select).toHaveValue('gpt-6-luna');
  await expect(page.getByText(/models available for your key/)).toBeVisible({ timeout: 30_000 });
  const options = await select.locator('option').allInnerTexts();
  expect(options.length).toBeGreaterThan(3);
  expect(options.some((o) => o.includes('gpt-6-luna'))).toBe(true);
  await expect(page.getByTestId('effort-medium')).toHaveAttribute('aria-pressed', 'true');

  await page.getByTestId('effort-low').click();
  await select.selectOption({ index: 1 });
  const chosen = await select.inputValue();
  await page.getByTestId('save-settings').click();
  await expect(page.getByText('Saved')).toBeVisible();
  const saved = await sw.evaluate(async () => (await chrome.storage.local.get('settings')).settings);
  expect(saved).toMatchObject({ effort: 'low', model: chosen });

  // Custom model id.
  await select.selectOption('__custom__');
  await page.getByTestId('model-input').fill('gpt-6-luna');
  await page.getByTestId('effort-medium').click();
  await page.getByTestId('save-settings').click();
  await expect(page.getByText('Saved')).toBeVisible();
  const saved2 = await sw.evaluate(async () => (await chrome.storage.local.get('settings')).settings);
  expect(saved2).toMatchObject({ effort: 'medium', model: 'gpt-6-luna' });
  await context.close();
});
