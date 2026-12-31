// End-to-end: error states, short pages, restricted pages and settings.

import { expect, test } from '@playwright/test';
import { activeBadge, apiCalls, FIXTURES, launch, overlay, toggle } from './helpers';

test('invalid key shows "rejected" with a settings button, then recovers', async () => {
  const { context, sw } = await launch();
  const options = await context.newPage();
  await options.goto(`chrome-extension://${new URL(sw.url()).host}/options.html`);
  await options.getByTestId('key-input').fill('sk-invalid-easydigest-test-key');
  await options.getByRole('button', { name: 'Save key', exact: true }).click();
  await expect(options.getByText('OpenAI API key saved.')).toBeVisible();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.html`);
  await toggle(sw, page);
  const ov = overlay(page);
  await expect(ov).toHaveAttribute('data-status', 'error', { timeout: 60_000 });
  await expect(page.getByTestId('notice')).toContainText('rejected');
  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('settings')).toBeVisible();
  await expect(page.getByTestId('key-input')).toHaveCount(0);
  await options.getByTestId('remove-model-key').click();
  await expect(options.getByText('OpenAI API key removed.')).toBeVisible();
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
  await expect(page.getByTestId('effort-medium')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('fast-first-view')).not.toBeChecked();

  await page.getByTestId('effort-low').click();
  await select.selectOption('claude-haiku-5-5');
  await page.getByTestId('save-settings').click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  const saved = await sw.evaluate(async () => (await chrome.storage.local.get('settings')).settings);
  expect(saved).toMatchObject({ effort: 'low', model: 'claude-haiku-5-5' });

  await select.selectOption('gpt-6-luna');
  await page.getByTestId('effort-medium').click();
  await page.getByTestId('save-settings').click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  const saved2 = await sw.evaluate(async () => (await chrome.storage.local.get('settings')).settings);
  expect(saved2).toMatchObject({ effort: 'medium', model: 'gpt-6-luna' });
  await context.close();
});
