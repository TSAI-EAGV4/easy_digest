// End-to-end: "Behind the scenes" with Claude, live while the agent works (the OpenAI
// side is covered in ask.spec.ts). SHOTS=<dir> also saves screenshots for a visual check.

import { expect, test } from '@playwright/test';
import { FIXTURES, launch, toggle } from './helpers';

test('behind the scenes: Claude, dark theme, narrow window', async () => {
  const { context, sw } = await launch();
  await sw.evaluate(() => chrome.storage.local.set({ settings: { theme: 'dark' } }));
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.html`);
  await toggle(sw, page);
  await page.getByTestId('tab-ask').click();
  await page.getByTestId('ask-model').selectOption('claude-haiku-5-5');
  await page.getByTestId('view-behind').click();
  await page.getByTestId('ask-input').fill('How hot should the oven be? Show me the key line.');
  await page.getByTestId('ask-send').click();

  // Calls appear as they happen, without leaving this view.
  const calls = page.getByTestId('llm-call');
  await expect(calls.first()).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('ask-send')).toHaveText('Ask', { timeout: 120_000 });
  const n = await calls.count();
  expect(n).toBeGreaterThan(1);

  const request = calls.nth(1).getByTestId('call-request');
  await request.locator('button').first().click();
  await expect(request).toContainText('api.anthropic.com/v1/messages');
  await expect(request.getByTestId('entry').first()).toContainText('How hot');
  await expect(request.locator('.ed-entry.is-new').last()).toContainText('Tool result');
  const shot = async (name: string) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
  await shot('claude-request');

  const response = calls.nth(n - 1).getByTestId('call-response');
  await response.locator('button').first().click();
  await expect(response).toContainText('give_answer');
  await response.getByTestId('raw-json').click();
  await expect(response.locator('.ed-json')).toContainText('"stop_reason": "tool_use"');

  await page.setViewportSize({ width: 480, height: 800 });
  await request.scrollIntoViewIfNeeded();
  await shot('claude-narrow');
  const list = page.locator('.ed-ask-list');
  expect(await list.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);

  await page.getByTestId('view-answer').click();
  await expect(page.getByTestId('ask-answer')).toBeVisible();
  await context.close();
});
