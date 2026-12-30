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
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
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

test('settings: the two models, effort and save', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  const extId = new URL(sw.url()).host;
  await page.goto(`chrome-extension://${extId}/options.html`);
  const select = page.getByTestId('model-select');
  await expect(select).toHaveValue('gpt-6-luna');
  const values = await select.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  expect(values).toEqual(['gpt-6-luna', 'claude-haiku-5-5']);
  await expect(page.getByTestId('effort-low')).toHaveAttribute('aria-pressed', 'true');

  await page.getByTestId('effort-medium').click();
  await select.selectOption('claude-haiku-5-5');
  await page.getByTestId('save-settings').click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  const saved = await sw.evaluate(async () => (await chrome.storage.local.get('settings')).settings);
  expect(saved).toMatchObject({ effort: 'medium', model: 'claude-haiku-5-5' });

  await select.selectOption('gpt-6-luna');
  await page.getByTestId('effort-low').click();
  await page.getByTestId('save-settings').click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  const saved2 = await sw.evaluate(async () => (await chrome.storage.local.get('settings')).settings);
  expect(saved2).toMatchObject({ effort: 'low', model: 'gpt-6-luna' });
  await context.close();
});
