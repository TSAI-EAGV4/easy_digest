// Resizing the panel by dragging its left edge. No OpenAI calls.

import { expect, test, type Page } from '@playwright/test';
import { apiCalls, FIXTURES, launch, overlay, toggle } from './helpers';

const width = (page: Page) => page.getByTestId('panel').evaluate((el) => Math.round(el.getBoundingClientRect().width));

async function dragBy(page: Page, dx: number) {
  // Wait for the slide-in animation to finish so the handle is where it will stay.
  await page.getByTestId('panel').evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  const box = (await page.getByTestId('resize').boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(x + (dx * i) / 8, y);
  await expect(page.getByTestId('resize-label')).toContainText('% of window');
  await page.mouse.up();
}

test('drag the left edge to resize; width is kept, clamped and resettable', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/short.html`);
  await toggle(sw, page);
  await expect(overlay(page)).toHaveAttribute('data-status', 'short');

  const start = await width(page);
  await dragBy(page, -240);
  expect(Math.abs((await width(page)) - (start + 240))).toBeLessThanOrEqual(3);
  await expect(page.getByTestId('resize-label')).toHaveCount(0);

  // Kept after closing and reopening.
  const dragged = await width(page);
  await page.keyboard.press('Escape');
  await expect(overlay(page)).toHaveCount(0);
  await toggle(sw, page);
  await expect(overlay(page)).toBeVisible();
  await expect.poll(() => width(page)).toBe(dragged);

  // Never wider than the window minus a strip of page, never narrower than 360px.
  await dragBy(page, -2000);
  expect(await width(page)).toBe(1440 - 48);
  await dragBy(page, 3000);
  expect(await width(page)).toBe(360);

  // Keyboard: ← widens by 40px.
  await page.getByTestId('resize').focus();
  await page.keyboard.press('ArrowLeft');
  expect(await width(page)).toBe(400);

  // Double-click resets to the default width.
  await page.getByTestId('resize').dblclick();
  await expect.poll(() => width(page)).toBe(start);

  expect(await apiCalls(sw)).toBe(0);
  await context.close();
});
