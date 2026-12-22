// The page is squeezed beside the panel, and both can be used. No model calls.

import { expect, test, type Page } from '@playwright/test';
import { FIXTURES, launch, overlay, toggle } from './helpers';

const PAGE = 1008; // 70% of 1440
const right = (page: Page, sel: string) => page.locator(sel).evaluate((el) => Math.round(el.getBoundingClientRect().right));
const panelLeft = (page: Page) => page.getByTestId('panel').evaluate((el) => innerWidth - (el as HTMLElement).offsetWidth);

test('the page takes 70%, both stay usable, and closing puts everything back', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/layout.html`);
  const before = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('body *')].map((e) => e.getAttribute('style') || null));
  await toggle(sw, page);
  await expect(overlay(page)).toHaveAttribute('data-status', 'short');

  // 70 / 30, and nothing of the page is under the panel. A closed drawer stays closed.
  expect(await panelLeft(page)).toBe(PAGE);
  for (const sel of ['body > main', 'body > header', '#menu', '#chat']) expect(await right(page, sel), sel).toBeLessThanOrEqual(PAGE);
  expect(await right(page, '#drawer')).toBe(1740);

  // The page: click, type, Esc and scroll are its own, and the panel stays open.
  await page.locator('#menu').click();
  await expect(page.locator('#count')).toHaveText('1');
  await page.locator('#search').click();
  await page.keyboard.type('a+b-');
  await expect(page.locator('#search')).toHaveValue('a+b-');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  await expect(overlay(page)).toHaveCount(1);
  await page.mouse.move(300, 500);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(300);

  // The panel: works too, and scrolling over it leaves the page alone.
  await page.getByTestId('tab-ask').click();
  await page.getByTestId('ask-input').fill('hello');
  await page.mouse.move(1300, 500);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollY)).toBe(300);

  // Dragging the edge refits the page.
  await page.getByTestId('resize').focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await expect.poll(() => panelLeft(page)).toBe(PAGE - 120);
  for (const sel of ['body > main', 'body > header', '#chat']) await expect.poll(() => right(page, sel), sel).toBeLessThanOrEqual(PAGE - 120);

  // Something the page adds later is fitted too.
  await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<div id="late" style="position:fixed;bottom:0;left:0;right:0;height:40px">Cookies?</div>'));
  await expect.poll(() => right(page, '#late')).toBeLessThanOrEqual(PAGE - 120);

  // Closed: full width again, with no trace left.
  await page.keyboard.press('Escape');
  await expect(overlay(page)).toHaveCount(0);
  expect(await right(page, 'body > header')).toBe(await page.evaluate(() => document.documentElement.clientWidth));
  await page.evaluate(() => document.querySelector('#late')!.remove());
  expect(await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('body *')].map((e) => e.getAttribute('style') || null))).toEqual(before);
  await context.close();
});
