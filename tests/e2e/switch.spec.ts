// End-to-end: one chat, asked from the page and from the digest in turn. Real model.

import { expect, test, type Page, type Worker } from '@playwright/test';
import { FIXTURES, launch, overlay } from './helpers';

const READY = 60_000;
test.describe.configure({ mode: 'parallel' });

async function rightClick(sw: Worker, page: Page, selectionText: string) {
  await page.bringToFront();
  await sw.evaluate(async (selectionText) => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    await (globalThis as any).easyDigestMenuClick({ menuItemId: 'ask-selection', selectionText }, tab);
  }, selectionText);
}

for (const wait of [true, false]) {
  test(`page → digest (${wait ? 'ready' : 'still being written'}) → page, in one chat`, async () => {
    const { context, sw } = await launch();
    const page = await context.newPage();
    page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
    page.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
    sw.on('console', (m) => console.log('WORKER', m.text()));
    await page.goto(`${FIXTURES}/article.html`);
    const input = page.getByTestId('ask-input');
    const answers = page.getByTestId('ask-answer');
    const send = async (q: string, n: number) => {
      await expect(input).toBeFocused();
      await page.keyboard.type(q);
      await page.keyboard.press('Enter');
      await expect(page.getByTestId('ask-turn')).toHaveCount(n);
      await expect(answers).toHaveCount(n, { timeout: READY });
    };

    await rightClick(sw, page, 'A sourdough starter is a stable community of wild yeasts');
    await send('Explain this simply.', 1);

    // Digest text, with the right-click menu.
    await page.getByTestId('tab-digest').click();
    if (wait) await expect(overlay(page)).toHaveAttribute('data-status', 'ready', { timeout: READY });
    else await expect(page.getByTestId('overview')).toBeVisible({ timeout: READY });
    const picked = await page.getByTestId('overview').innerText();
    await page.getByTestId('overview').click({ clickCount: 3 });
    await rightClick(sw, page, picked.slice(0, 60));
    await send('meaning?', 2);

    // Digest text, with the small box next to it.
    await page.getByTestId('tab-digest').click();
    await page.getByTestId('overview').click({ clickCount: 3 });
    await page.getByTestId('ask-popover-input').fill('Say it in five words.');
    await page.keyboard.press('Enter');
    await expect(answers).toHaveCount(3, { timeout: READY });

    // From the digest while an answer is being written: the question waits in the text box.
    await input.fill('Find three recent studies on this and compare what they say.'); // slow enough to stop
    await page.keyboard.press('Enter');
    await page.getByTestId('tab-digest').click();
    await page.getByTestId('overview').click({ clickCount: 3 });
    await page.getByTestId('ask-popover-input').fill('Why is that?');
    await page.keyboard.press('Enter');
    await expect(input).toHaveValue('Why is that?');
    await expect(page.getByTestId('ask-selection')).toBeVisible();
    await page.getByTestId('ask-stop').click();
    await page.getByTestId('ask-send').click();
    await expect(page.getByTestId('ask-turn')).toHaveCount(5);
    await expect(answers).toHaveCount(4, { timeout: READY });

    // And the page again.
    await rightClick(sw, page, 'The acids lower the pH');
    await input.fill('Which fact matters most here?');
    await page.keyboard.press('Enter');
    await expect(answers).toHaveCount(5, { timeout: READY });
    await context.close();
  });
}

test('a new copy of the script (after an extension reload) replaces the old panel', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/short.html`);
  const roots = page.locator('easydigest-root');
  await rightClick(sw, page, 'some text');
  await expect(roots).toHaveCount(1);
  await sw.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    await chrome.scripting.executeScript({ target: { tabId: tab.id! }, files: ['content.js'] });
  });
  await expect(roots).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).marginRight)).toBe('0px');
  await rightClick(sw, page, 'other text');
  await expect(roots).toHaveCount(1);
  await expect(page.getByTestId('ask-selection')).toContainText('other text');
  await context.close();
});

test('a panel cut off by an extension reload says so everywhere, and still resizes and closes', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${FIXTURES}/article.html`);
  await rightClick(sw, page, 'some text');
  await expect(page.getByTestId('ask-input')).toBeFocused();
  // The test browser can't bring back a reloaded extension, so take away what Chrome takes away.
  await sw.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    await chrome.scripting.executeScript({ target: { tabId: tab.id! }, func: () => void ((globalThis as any).chrome = {}) });
  });
  await page.keyboard.type('meaning?');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('ask-error')).toContainText('Refresh this page');
  await expect(page.getByTestId('ask-send')).toBeVisible();

  await page.getByTestId('tab-digest').click();
  await expect(overlay(page)).toContainText('Refresh this page');
  const box = (await page.getByTestId('resize').boundingBox())!;
  await page.mouse.move(box.x + 7, 300);
  await page.mouse.down();
  await page.mouse.move(box.x - 100, 300, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByTestId('resize-label')).toHaveCount(0);
  await page.getByTestId('close').click();
  await expect(overlay(page)).toHaveCount(0);
  expect(errors).toEqual([]);
  await context.close();
});
