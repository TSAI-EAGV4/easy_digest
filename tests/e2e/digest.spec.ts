// End-to-end: the main flow on the fixture article, with the real model.
// One long test so the page is digested only once (each digest is a paid call).

import { expect, test, type Locator, type Page } from '@playwright/test';
import { apiCalls, FIXTURES, launch, overlay, toggle } from './helpers';

const READY = 180_000;

async function ctrlWheel(page: Page, target: Locator, deltaY: number) {
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + Math.min(20, box.height / 2));
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, deltaY);
  await page.keyboard.up('Control');
  await page.waitForTimeout(450); // one level per gesture: let the lock expire
}

test('streamed digest, zoom levels, per-point zoom, deepen, jump to source, cache, close', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.html`);

  // --- Open and digest ---
  const t0 = Date.now();
  await toggle(sw, page);
  const ov = overlay(page);
  await expect(ov).toBeVisible();
  await expect(page.getByTestId('skeleton')).toBeVisible();
  // The default view streams in: points appear while the model is still writing.
  await expect(page.getByTestId('writing')).toBeVisible({ timeout: READY });
  const firstContent = Date.now() - t0;
  await expect(ov).toHaveAttribute('data-status', 'ready', { timeout: READY });
  console.log(`first content ${firstContent} ms, default view ready ${Date.now() - t0} ms`);
  // The other levels come from two more calls: the page-wide ones (-2 and -1 overview)
  // run alongside the first view, each point's gist / detail right after it.
  await expect(page.getByTestId('levels-pending')).toHaveCount(0, { timeout: READY });
  expect(await apiCalls(sw)).toBe(3);

  // --- Level 0 format: overview, numbered "Heading: 1–2 lines", conclusion ---
  await expect(page.getByTestId('overview')).not.toBeEmpty();
  const points = page.getByTestId('point');
  const n = await points.count();
  expect(n).toBeGreaterThanOrEqual(4);
  expect(n).toBeLessThanOrEqual(9);
  for (let i = 0; i < n; i++) {
    const text = (await points.nth(i).innerText()).replace(/\s+/g, ' ');
    expect(text).toMatch(new RegExp(`^${i + 1} .+?: .+`));
  }
  await expect(page.getByTestId('conclusion')).not.toBeEmpty();
  const headings = await page.locator('.ed-point-heading').allInnerTexts();

  // --- Global levels -2..+1 come from those two calls: no new requests ---
  const label = page.getByTestId('level-label');
  const time = page.getByTestId('reading-time');
  const time0 = await time.innerText();
  await expect(label).toContainText('0 ·');
  await expect(page.getByRole('group', { name: 'Digest depth' }).getByRole('button', { name: /^Level / })).toHaveCount(5);
  for (const expected of ['-1', '-2']) {
    await page.getByTestId('zoom-out').click();
    await expect(label).toContainText(expected);
  }
  await expect(page.getByTestId('bullets').locator('li')).toHaveCount(3);
  await expect(page.getByTestId('zoom-out')).toBeDisabled();
  await page.keyboard.press('-');
  await expect(label).toContainText('-2');
  await expect(time).not.toHaveText(time0);
  await page.getByTestId('zoom-in').click(); // -1: outline
  expect(await page.locator('.ed-point-heading').allInnerTexts()).toEqual(headings);
  await page.getByTestId('zoom-in').click(); // 0
  await page.getByTestId('zoom-in').click(); // +1
  await expect(label).toContainText('+1');
  await expect(points.first().locator('.ed-point-text')).not.toBeEmpty();
  expect(await page.locator('.ed-point-title').allInnerTexts()).toEqual(headings.map((h) => h.replace(/:$/, '')));
  expect(await apiCalls(sw)).toBe(3);

  // Keyboard: "-" zooms out when the overlay has focus.
  await page.keyboard.press('-');
  await expect(label).toContainText('0 ·');

  // --- Plain scroll moves the digest, never the page ---
  const body = page.getByTestId('body');
  await body.hover();
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.mouse.wheel(0, -2000);
  await page.waitForTimeout(300);

  // --- Ctrl + scroll over a point zooms only that point, not the browser ---
  const zoomBefore = await page.evaluate(() => [window.devicePixelRatio, visualViewport!.scale]);
  const p2 = points.nth(1);
  await ctrlWheel(page, p2, -100);
  await expect(p2).toHaveAttribute('data-level', '1');
  await expect(p2.getByTestId('point-badge')).toHaveText('+1');
  await expect(points.nth(0)).toHaveAttribute('data-level', '0');
  expect(await page.evaluate(() => [window.devicePixelRatio, visualViewport!.scale])).toEqual(zoomBefore);

  // One level per gesture: a burst of events moves just one level.
  await ctrlWheel(page, p2, -100);
  await expect(p2).toHaveAttribute('data-level', '2');
  await expect(p2.locator('.ed-blocks')).toBeVisible({ timeout: READY }); // deepen call
  expect(await apiCalls(sw)).toBe(4);
  const blocks2 = await p2.locator('.ed-block').count();
  expect(blocks2).toBeGreaterThanOrEqual(2);

  await ctrlWheel(page, p2, -100);
  await expect(p2).toHaveAttribute('data-level', '2');
  await expect(p2.getByTestId('point-zoom-in')).toBeDisabled();
  expect(await apiCalls(sw)).toBe(4);

  // Back down: cached levels, no new calls.
  await ctrlWheel(page, p2, 100);
  await expect(p2).toHaveAttribute('data-level', '1');
  await ctrlWheel(page, p2, 100);
  await expect(p2).toHaveAttribute('data-level', '0');
  await expect(p2.getByTestId('point-badge')).toHaveCount(0);
  expect(await apiCalls(sw)).toBe(4);

  // --- Hover shows what a zoom would act on: a point box with its own − / + ---
  await p2.hover();
  await expect(p2).toHaveClass(/is-target/);
  await expect(page.getByTestId('zoom-guide')).toContainText('Point 2');
  await page.keyboard.down('Control');
  await expect(p2).toHaveClass(/is-zoomkey/);
  await page.keyboard.up('Control');
  await p2.getByTestId('point-zoom-in').click();
  await expect(p2).toHaveAttribute('data-level', '1');
  await expect(p2.getByTestId('point-level')).toHaveText('+1');
  await p2.getByTestId('point-zoom-out').click();
  await expect(p2).toHaveAttribute('data-level', '0');

  // Away from points the whole article is boxed, and Ctrl + scroll zooms it all.
  const article = page.getByTestId('article');
  await page.getByTestId('overview').hover();
  await expect(article).toHaveClass(/is-target/);
  await expect(p2).not.toHaveClass(/is-target/);
  await expect(page.getByTestId('zoom-guide')).toContainText('Whole article');
  await ctrlWheel(page, page.getByTestId('overview'), 100);
  await expect(label).toContainText('-1');
  await ctrlWheel(page, page.getByTestId('overview'), -100);
  await expect(label).toContainText('0 ·');

  // --- Global +2: one deepen call for every point not cached yet ---
  await page.getByTestId('zoom-in').click();
  await page.getByTestId('zoom-in').click();
  await expect(label).toContainText('+2');
  await expect(page.locator('.ed-point .ed-blocks')).toHaveCount(n, { timeout: READY });
  await expect(page.getByTestId('zoom-in')).toBeDisabled();
  await page.keyboard.press('+');
  await expect(label).toContainText('+2');
  expect(await apiCalls(sw)).toBe(5);
  for (let i = 0; i < 2; i++) await page.getByTestId('zoom-out').click();

  // --- Jump to source ---
  const found = await page.getByTestId('jump').evaluateAll((els) => els.filter((e) => !(e as HTMLButtonElement).disabled).length);
  console.log(`source located for ${found}/${n} points`);
  expect(found / n).toBeGreaterThanOrEqual(0.8);
  const last = points.nth(n - 1);
  await last.hover();
  await last.getByTestId('jump').click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
  expect(await page.evaluate(() => CSS.highlights.has('easydigest'))).toBe(true);
  await expect(ov).not.toHaveClass(/is-peek/); // the passage shows next to the panel
  // In a small window the panel steps aside until asked back.
  await page.setViewportSize({ width: 640, height: 900 });
  await last.hover();
  await last.getByTestId('jump').click();
  await expect(ov).toHaveClass(/is-peek/);
  await page.getByTestId('back-to-digest').click();
  await expect(ov).not.toHaveClass(/is-peek/);
  await page.setViewportSize({ width: 1440, height: 900 });
  expect(await page.evaluate(() => CSS.highlights.has('easydigest'))).toBe(false);

  // --- Esc closes; reopening is served from cache ---
  await page.keyboard.press('Escape');
  await expect(ov).toHaveCount(0);
  const callsBefore = await apiCalls(sw);
  await toggle(sw, page);
  await expect(ov).toHaveAttribute('data-status', 'ready', { timeout: 10_000 });
  await expect(page.getByTestId('model-meta')).toContainText('from cache');
  // Deepened points were cached too.
  await page.getByTestId('zoom-in').click();
  await page.getByTestId('zoom-in').click();
  await expect(page.locator('.ed-point .ed-blocks')).toHaveCount(n);
  expect(await apiCalls(sw)).toBe(callsBefore);

  // --- ✕ closes; a second toolbar click toggles closed too ---
  // Settings and back: the digest is at the same place.
  const place = await body.evaluate((e) => ((e.scrollTop = 150), e.scrollTop));
  expect(place).toBeGreaterThan(0);
  await page.getByTestId('settings-btn').click();
  await expect(page.frameLocator('[data-testid="setup-frame"]').getByTestId('save-settings')).toBeVisible();
  expect(await body.evaluate((e) => e.scrollTop)).toBe(0);
  await page.getByTestId('settings-done').click();
  await expect(page.getByTestId('article')).toBeVisible();
  expect(await body.evaluate((e) => e.scrollTop)).toBe(place);

  await page.getByTestId('close').click();
  await expect(ov).toHaveCount(0);
  await toggle(sw, page);
  await expect(ov).toBeVisible();
  await toggle(sw, page);
  await expect(ov).toHaveCount(0);

  await context.close();
});
