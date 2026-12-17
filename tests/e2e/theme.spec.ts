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
