// End-to-end: the Ask chat stays while the tab is open, and the wheel scrolls every part
// of the Ask tab. Real model. SHOTS=<dir> also saves screenshots.

import { expect, test, type Locator } from '@playwright/test';
import { apiCalls, FIXTURES, launch, overlay, setSettings, toggle } from './helpers';

const READY = 120_000;
const top = (l: Locator) => l.evaluate((e) => e.scrollTop);

test('chat survives closing (even mid-answer), reloading, and its tab; past chats open on any page', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.html`);
  await toggle(sw, page);
  await page.getByTestId('tab-ask').click();
  await page.getByTestId('ask-input').fill('How hot should the oven be?');
  await page.getByTestId('ask-send').click();
  await expect(page.getByTestId('ask-turn')).toHaveCount(1);

  // Close with ✕ while the agent works: the answer is there after reopening.
  await page.getByTestId('close').click();
  await expect(overlay(page)).toHaveCount(0);
  await toggle(sw, page);
  await expect(page.getByTestId('tab-ask')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('ask-answer')).toBeVisible({ timeout: READY });

  // Close with the toolbar icon, reload the page: still there, and the chat goes on.
  await toggle(sw, page);
  await expect(overlay(page)).toHaveCount(0);
  await page.reload();
  await toggle(sw, page);
  await expect(page.getByTestId('ask-answer')).toBeVisible();
  await page.getByTestId('ask-input').fill('And for how long? Reply in one sentence.');
  await page.getByTestId('ask-send').click();
  await expect(page.getByTestId('ask-answer')).toHaveCount(2, { timeout: READY });
  await page.getByTestId('view-behind').click();
  await page.getByTestId('ask-turn').last().getByTestId('call-request').first().locator('button').first().click();
  // The follow-up continued the conversation the provider kept, across the reload.
  const kept = page.getByTestId('ask-turn').last().getByTestId('kept').first();
  await kept.locator('button').first().click();
  await expect(kept.getByTestId('entry').first()).toContainText('How hot should the oven be?');

  // Another page, in another tab: a chat of its own, with the first one under Previous chats.
  const other = await context.newPage();
  await other.goto(`${FIXTURES}/short.html`);
  await page.close();
  await toggle(sw, other);
  await other.getByTestId('tab-ask').click();
  await expect(other.getByTestId('ask-turn')).toHaveCount(0);
  await expect(other.getByTestId('ask-previous')).toContainText('(1)');
  await other.getByTestId('ask-previous').click();
  await expect(other.getByTestId('previous-chat')).toContainText('How hot should the oven be?');
  await expect(other.getByTestId('previous-chat')).toContainText('Sourdough');
  if (process.env.SHOTS) await other.screenshot({ path: `${process.env.SHOTS}/previous.png` });
  await other.getByTestId('previous-chat').click();
  await expect(other.getByTestId('ask-answer')).toHaveCount(2);
  await expect(other.getByTestId('elsewhere')).toContainText('Sourdough');
  // It is there to read; a new question starts a chat about this page.
  await expect(other.getByTestId('ask-input')).toHaveCount(0);
  if (process.env.SHOTS) await other.screenshot({ path: `${process.env.SHOTS}/previous-open.png` });
  await other.getByTestId('ask-here').click();
  await expect(other.getByTestId('ask-turn')).toHaveCount(0);
  await expect(other.getByTestId('ask-input')).toBeEnabled();

  // They can be deleted in the settings.
  await other.getByTestId('settings-btn').click();
  const settings = other.frameLocator('[data-testid="setup-frame"]');
  await settings.getByTestId('clear-chats').click();
  await settings.getByRole('alertdialog', { name: 'Delete past chats?' }).getByRole('button', { name: 'Delete chats', exact: true }).click();
  await expect(settings.getByTestId('settings')).toContainText('Deleted 1 past chat');
  await other.getByTestId('tab-ask').click();
  await other.getByTestId('ask-previous').click();
  await expect(other.getByText('No previous chats yet.')).toBeVisible();
  await context.close();
});

test('saved Ask chats open and delete individually without model calls', async () => {
  const { context, sw } = await launch();
  try {
    const articleUrl = `${FIXTURES}/article.html`;
    const page = await context.newPage();
    const other = await context.newPage();
    await page.goto(articleUrl);
    await other.goto(`${FIXTURES}/short.html`);

    await sw.evaluate(async (url) => {
      const page = { title: 'Sourdough', url };
      const first = { id: 'first', kind: 'ask', page, question: 'What is the first step?', turns: 1, model: 'gpt-6-luna', usedAt: 2 };
      const second = { ...first, id: 'second', question: 'What is the second step?', usedAt: 1 };
      const body = (chat: typeof first) => ({
        ...chat,
        effort: 'medium',
        turns: [{
          question: chat.question,
          selected: '',
          steps: [],
          running: false,
          answer: { title: 'Saved answer', sections: [], sources: [], follow_ups: [], from_page: true },
        }],
        history: [],
      });
      await chrome.storage.local.set({ chatIndex: [first, second], 'chat:first': body(first), 'chat:second': body(second) });
    }, articleUrl);

    const openHistory = async (tab: typeof page) => {
      await tab.bringToFront();
      await sw.evaluate(async () => {
        const [active] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
        await (globalThis as any).easyDigestMenuClick({ menuItemId: 'history-ask' }, active);
      });
    };

    await openHistory(page);
    await page.getByTestId('previous-chat').filter({ hasText: 'What is the first step?' }).click();
    await expect(page.getByTestId('ask-answer')).toContainText('Saved answer');
    await page.getByTestId('close').click();
    await expect(overlay(page)).toHaveCount(0);

    await openHistory(other);
    const firstRow = other.getByRole('listitem').filter({ hasText: 'What is the first step?' });
    await firstRow.getByTestId('delete-previous-chat').click();
    await firstRow.getByTestId('cancel-delete-previous-chat').click();
    await expect(firstRow).toBeVisible();
    await firstRow.getByTestId('delete-previous-chat').click();
    await firstRow.getByTestId('confirm-delete-previous-chat').click();
    await expect(firstRow).toHaveCount(0);
    await expect(other.getByTestId('previous-chat')).toHaveText(/What is the second step/);

    await openHistory(page);
    await expect(page.getByTestId('ask-turn')).toHaveCount(0);
    await expect(page.getByTestId('previous-chat')).toHaveText(/What is the second step/);
    expect(await apiCalls(sw)).toBe(0);
  } finally {
    await context.close();
  }
});

test('Ask and Debate reuse saved work after a Chromium restart', async ({}, testInfo) => {
  const profile = testInfo.outputPath('chat-restart-profile');
  const url = `${FIXTURES}/short.html`;
  const question = 'Should the shop open earlier?';
  const first = await launch(profile);
  try {
    await setSettings(first.sw, { model: 'gpt-6-luna', askModel: 'gpt-6-luna', apiKeyOverride: 'fixture-model-key' });
    const page = await first.context.newPage();
    await page.goto(url);
    await first.sw.evaluate(async ({ url, question }) => {
      const article = { title: 'Opening hours', url };
      const chat = { id: 'saved', kind: 'ask', page: article, question: 'When does it open?', turns: 1, model: 'gpt-6-luna', usedAt: 1 };
      const turn = {
        question: chat.question, selected: '', steps: [], running: false,
        answer: { title: 'Saved opening hours', sections: [], sources: [], from_page: true, follow_ups: [] },
      };
      const date = '2026-01-01T00:00:00.000Z';
      const debate = {
        id: 'D-1', question, page_title: article.title, page_url: url, page_side: 'yes',
        page_position: 'Customers would have more time.', arguments: ['Customers arrive before work.'],
        sources: [{
          name: 'Local paper', title: 'Shop hours', url: 'https://example.org/hours', side: 'depends',
          position: 'Staff scheduling also matters.',
          replies: [{ argument: 1, stance: 'partly', reason: 'Morning hours add staffing costs.', quote: 'Early opening adds a staffing cost.' }],
        }],
        common_ground: 'Hours matter to customers.', still_disputed: 'Demand varies by day.',
        left_out: 'Staffing takes time.', created: date, updated: date,
      };
      await chrome.storage.local.set({
        chatIndex: [chat],
        'chat:saved': { ...chat, effort: 'medium', turns: [turn], history: [] },
        debateLibrary: { next_id: 2, debates: [debate] },
      });
    }, { url, question });
    await toggle(first.sw, page);
    await page.getByTestId('tab-ask').click();
    await page.getByTestId('ask-previous').click();
    await page.getByTestId('previous-chat').click();
    await expect(page.getByTestId('ask-answer')).toContainText('Saved opening hours');
  } finally {
    await first.context.close();
  }

  const restarted = await launch(profile);
  try {
    await restarted.sw.evaluate(() => {
      const original = globalThis.fetch.bind(globalThis);
      globalThis.fetch = async (input, init) => {
        const url = String(input);
        if (!/^https:\/\/api\.(openai|anthropic)\.com\//.test(url)) return original(input, init);
        if (init?.method === 'HEAD') return new Response(null, { status: 204 });
        const { input: messages } = JSON.parse(String(init?.body));
        const latest = messages.findLast((message: { role?: string }) => message.role === 'user');
        if (JSON.parse(latest.content).selected_text !== 'Different selection') return new Response(null, { status: 400 });
        const answer = {
          title: 'Answer about the new selection', sections: [{ heading: 'Hours', body: 'The question uses a new selection.' }],
          sources: [], from_page: true, follow_ups: ['Which day?', 'What changed?', 'What if it is a holiday?'],
        };
        const event = {
          type: 'response.completed',
          response: { output: [{ type: 'function_call', name: 'give_answer', call_id: 'fresh', arguments: JSON.stringify(answer) }] },
        };
        return new Response(`data: ${JSON.stringify(event)}\n\n`);
      };
    });
    const page = await restarted.context.newPage();
    await page.goto(url);
    await toggle(restarted.sw, page);
    await expect(page.getByTestId('tab-digest')).toHaveAttribute('aria-selected', 'true');

    const openHistory = (kind: 'ask' | 'debate') => restarted.sw.evaluate(async (kind) => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      await (globalThis as any).easyDigestMenuClick({ menuItemId: `history-${kind}` }, tab);
    }, kind);
    await openHistory('ask');
    const askPanel = page.getByTestId('ask');
    const ask = async (question: string) => {
      await askPanel.getByTestId('ask-input').fill(question);
      await askPanel.getByTestId('ask-send').click();
    };
    await ask('WHEN   DOES IT OPEN?');
    await expect(askPanel.getByTestId('ask-answer')).toContainText('Saved opening hours');
    await ask('When does it open?');
    await expect(askPanel.getByTestId('ask-input')).toHaveValue('');
    await expect(askPanel.getByTestId('ask-turn')).toHaveCount(1);

    await openHistory('debate');
    await page.getByTestId('saved-debate').filter({ hasText: question }).click();
    await expect(page.frameLocator('[data-testid="debate-frame"]').getByRole('heading', { name: question, exact: true })).toBeVisible();
    expect(await apiCalls(restarted.sw)).toBe(0);

    await openHistory('ask');
    await askPanel.getByTestId('ask-new').click();
    await restarted.sw.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      await (globalThis as any).easyDigestMenuClick({ menuItemId: 'ask-selection', selectionText: 'Different selection' }, tab);
    });
    await expect(askPanel.getByTestId('ask-selection')).toContainText('Different selection');
    await ask('When does it open?');
    await expect(askPanel.getByTestId('ask-answer')).toContainText('Answer about the new selection');
    expect(await apiCalls(restarted.sw)).toBe(1);
  } finally {
    await restarted.context.close();
  }
});

test('the wheel scrolls the chat, the cards and the boxes inside them, not the page', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.html`);
  await toggle(sw, page);
  await page.getByTestId('tab-ask').click();
  await page.getByTestId('ask-input').fill('How hot should the oven be? Quote the key line.');
  await page.getByTestId('ask-send').click();
  await expect(page.getByTestId('ask-answer')).toBeVisible({ timeout: READY });
  await page.getByTestId('view-behind').click();
  if (process.env.SHOTS) {
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${process.env.SHOTS}/timeline.png` });
  }
  const request = page.getByTestId('call-request').first();
  await request.locator('button').first().click();
  const list = page.locator('.ed-ask-list');
  const pageTop = await page.evaluate(() => scrollY);

  // The timeline, down and up.
  await list.evaluate((e) => (e.scrollTop = 0));
  await page.getByTestId('inspector-sum').hover();
  await page.mouse.wheel(0, 400);
  await expect.poll(() => top(list)).toBeGreaterThan(300);
  await page.mouse.wheel(0, -200);
  await expect.poll(() => top(list)).toBeLessThan(250);

  // A long box inside a card scrolls by itself.
  await request.getByTestId('raw-json').click();
  await request.getByRole('button', { name: 'Unfold all' }).click();
  const box = request.getByTestId('json');
  await box.scrollIntoViewIfNeeded();
  await box.hover();
  const before = await top(list);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => top(box)).toBeGreaterThan(200);
  expect(Math.abs((await top(list)) - before)).toBeLessThan(5);
  await page.mouse.wheel(0, -150);
  await expect.poll(() => top(box)).toBeLessThan(200);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/timeline-json.png` });

  // The page underneath never moves.
  await page.locator('.ed-header').hover();
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(pageTop);
  await context.close();
});
