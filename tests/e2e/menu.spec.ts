// End-to-end: right-click on selected page text → Ask, with the real model. Chrome's
// native menu can't be clicked by a test, so the click handler is called with the event
// Chrome sends. SHOTS=<dir> also saves screenshots.

import { expect, test, type Page, type Worker } from '@playwright/test';
import { activeBadge, apiCalls, FIXTURES, launch, overlay, toggle } from './helpers';

const READY = 120_000;

async function menuClick(sw: Worker, page: Page, selectionText: string, noTab = false) {
  await page.bringToFront();
  await sw.evaluate(
    async ({ selectionText, noTab }) => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      await (globalThis as any).easyDigestMenuClick({ menuItemId: 'ask-selection', selectionText }, noTab ? { id: -1 } : tab);
    },
    { selectionText, noTab },
  );
}
const shot = async (page: Page, name: string) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });

test('right-click a selection: opens on Ask, waits for a question, digest only on demand', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.html`);
  const text = 'A sourdough starter is a stable community of wild yeasts and lactic acid bacteria';
  await menuClick(sw, page, text);

  // Ask is open with the quote, and nothing has been sent.
  await expect(page.getByTestId('ask-selection').locator('blockquote')).toHaveText(text);
  const input = page.getByTestId('ask-input');
  await expect(input).toBeFocused();
  await page.waitForTimeout(500);
  await shot(page, 'menu-open');
  expect(await apiCalls(sw)).toBe(0);
  await expect(overlay(page)).toHaveAttribute('data-status', 'idle');

  // The quote can be removed; a new selection replaces it while the panel is open.
  await page.getByTestId('ask-selection-remove').click();
  await expect(page.getByTestId('ask-selection')).toHaveCount(0);
  await menuClick(sw, page, text);
  await expect(page.getByTestId('ask-selection').locator('blockquote')).toHaveText(text);
  await expect(input).toBeFocused();
  await page.keyboard.type('Explain this in one sentence.');
  await page.keyboard.press('Enter');
  const turn = page.getByTestId('ask-turn');
  await expect(turn.locator('blockquote')).toHaveText(text);
  await expect(page.getByTestId('ask-selection')).toHaveCount(0);
  await expect(turn.getByTestId('ask-answer')).toBeVisible({ timeout: READY });

  // The model got the selection.
  await page.getByTestId('view-behind').click();
  await page.getByTestId('call-request').first().locator('button').first().click();
  await expect(page.getByTestId('entry').first()).toContainText('"selected_text": "A sourdough starter');
  await page.getByTestId('view-answer').click();

  // A second selection joins the same chat.
  await menuClick(sw, page, 'The acids lower the pH');
  await expect(turn).toHaveCount(1);
  await expect(page.getByTestId('ask-selection')).toContainText('The acids');

  // The digest starts when its tab is opened, and the chat stays.
  await page.getByTestId('tab-digest').click();
  await expect(overlay(page)).toHaveAttribute('data-status', 'ready', { timeout: READY });
  await page.getByTestId('tab-ask').click();
  await expect(turn).toHaveCount(1);

  // Closed and opened from the toolbar, it reopens where it was left, on Ask, with the chat.
  await page.getByTestId('close').click();
  await expect(overlay(page)).toHaveCount(0);
  await toggle(sw, page);
  await expect(page.getByTestId('tab-ask')).toHaveAttribute('aria-selected', 'true');
  await expect(turn).toHaveCount(1);
  await context.close();
});

test('right-click a selection in a PDF; menu item exists; restricted pages get a badge', async () => {
  const { context, sw } = await launch();
  // Updating fails unless the item is there. The worker adds it just after starting.
  const missing = () => sw.evaluate(() => new Promise((r) => chrome.contextMenus.update('ask-selection', {}, () => r(chrome.runtime.lastError?.message ?? null))));
  await expect.poll(missing).toBeNull();

  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.pdf`);
  await menuClick(sw, page, 'A sourdough starter is a stable community', true);
  await expect(page.getByTestId('ask-selection')).toContainText('stable community');
  await expect(page.getByTestId('ask-input')).toBeFocused();
  await page.getByRole('button', { name: 'Explain this simply.' }).click();
  await expect(page.getByTestId('ask-answer')).toBeVisible({ timeout: READY });

  await page.goto('chrome://version');
  await menuClick(sw, page, 'text');
  expect(await activeBadge(sw)).toBe('!');
  await context.close();
});
