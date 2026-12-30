// End-to-end: the Ask agent, with the real model and tools.
// Select text in the digest → popover → Ask tab shows the reasoning chain and the answer.

import { expect, test } from '@playwright/test';
import { FIXTURES, launch, overlay, toggle } from './helpers';

const READY = 120_000;

test('ask about selected text: popover, reasoning steps, answer, follow-up, new chat', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.html`);
  await toggle(sw, page);
  const ov = overlay(page);
  await expect(ov).toHaveAttribute('data-status', 'ready', { timeout: READY });

  // Select the first words of the overview: the popover opens next to them.
  const overview = page.getByTestId('overview');
  const box = (await overview.boundingBox())!;
  await page.mouse.move(box.x + 2, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x + Math.min(260, box.width - 4), box.y + 8, { steps: 8 });
  await page.mouse.up();
  const popover = page.getByTestId('ask-popover');
  await expect(popover).toBeVisible();

  // Esc closes only the popover, not the overlay.
  await page.keyboard.press('Escape');
  await expect(popover).toHaveCount(0);
  await expect(ov).toBeVisible();

  await page.mouse.move(box.x + 2, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x + Math.min(260, box.width - 4), box.y + 8, { steps: 8 });
  await page.mouse.up();
  await page.getByTestId('ask-popover-input').fill('What does the page say about this? Quote the key line.');
  await page.keyboard.press('Enter');

  // The Ask tab opens with the question and the live reasoning chain.
  await expect(page.getByTestId('ask')).toBeVisible();
  await expect(page.getByTestId('tab-ask')).toHaveAttribute('aria-selected', 'true');
  const turn = page.getByTestId('ask-turn').first();
  await expect(turn.locator('blockquote')).not.toBeEmpty();
  await expect(turn.getByTestId('ask-answer')).toBeVisible({ timeout: READY });
  await expect(turn.getByTestId('ask-error')).toHaveCount(0);

  // At least one page tool ran, and give_answer ended the loop.
  const tools = await turn.getByTestId('ask-step').evaluateAll((els) => els.map((e) => e.getAttribute('data-tool')));
  console.log('tools:', tools.join(', '));
  expect(tools).toContain('search_page');
  expect(tools[tools.length - 1]).toBe('give_answer');

  // A step expands to show its JSON arguments and result.
  await turn.getByTestId('ask-step').first().locator('summary').click();
  await expect(turn.locator('.ed-step-io pre').first()).toContainText('"query"');

  // A typed follow-up keeps the chat (the history goes with it).
  await page.getByTestId('ask-input').fill('Summarize that in one sentence.');
  await page.getByTestId('ask-send').click();
  await expect(page.getByTestId('ask-turn')).toHaveCount(2);
  await expect(page.getByTestId('ask-turn').nth(1).getByTestId('ask-answer')).toBeVisible({ timeout: READY });

  // Behind the scenes: one click shows every model call; one click goes back.
  await page.getByTestId('view-behind').click();
  await expect(page.getByTestId('ask-answer')).toHaveCount(0);
  const calls = turn.getByTestId('llm-call');
  expect(await calls.count()).toBeGreaterThan(1);
  const request = calls.nth(1).getByTestId('call-request');
  await request.locator('button').first().click();
  // The second request holds only the tool result; OpenAI kept the rest, which can be opened too.
  const entries = request.getByTestId('entry');
  await expect(entries.first()).toContainText('Tool result');
  await expect(request.getByTestId('kept')).toContainText('kept by OpenAI');
  await request.getByTestId('kept').locator('button').first().click();
  await expect(entries.first()).toContainText('selected_text');

  // Exact JSON: a tree that starts with only its top-level keys showing.
  await request.getByTestId('raw-json').click();
  const json = request.getByTestId('json');
  await expect(json).toContainText('"previous_response_id"');
  const allTools = json.getByRole('button', { name: /"tools"/ });
  await expect(allTools).toHaveAttribute('aria-expanded', 'false');
  await expect(allTools).toContainText('12 items');
  await expect(json.getByRole('button', { expanded: true })).toHaveCount(1); // only the outermost
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/json-folded.png` });
  await allTools.click();
  await expect(json).toContainText('search_page · ');
  await request.getByRole('button', { name: 'Fold all', exact: true }).click();
  await expect(json.getByRole('button', { expanded: true })).toHaveCount(1);
  await request.getByRole('button', { name: 'Unfold all' }).click();
  await expect(json).toContainText('"parameters"');
  await expect(json.getByRole('button', { expanded: false })).toHaveCount(0);
  await calls.nth(0).getByTestId('call-response').locator('button').first().click();
  await expect(calls.nth(0).getByTestId('entry').last()).toContainText('query');
  // The response's exact JSON starts folded too.
  const response = calls.nth(0).getByTestId('call-response');
  await response.getByTestId('raw-json').click();
  await expect(response.getByTestId('json')).toContainText('"created_at"');
  await expect(response.getByTestId('json').getByRole('button', { name: /"output"/ })).toHaveAttribute('aria-expanded', 'false');
  await expect(response.getByTestId('json').getByRole('button', { expanded: true })).toHaveCount(1);
  await response.scrollIntoViewIfNeeded();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/json-response.png` });
  // Tool calls are cards of their own, after the LLM call that asked for them; the answer is last.
  const search = turn.getByTestId('tool-call').first();
  await search.getByRole('button', { name: /Output/ }).click();
  await expect(search).toContainText('"matches"');
  const cards = await turn.locator('.ed-tl').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.testid));
  expect(cards.slice(0, 2)).toEqual(['llm-call', 'tool-call']);
  expect(cards[cards.length - 1]).toBe('final-answer');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${process.env.SHOT_NAME ?? 'behind'}.png` });
  await page.getByTestId('view-answer').click();
  await expect(turn.getByTestId('ask-answer')).toBeVisible();

  // The log downloads as JSON with the conversation and every step.
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('ask-download').click()]);
  const log = JSON.parse(await (await download.createReadStream()).toArray().then((b) => Buffer.concat(b).toString()));
  expect(log.turns).toHaveLength(2);
  const first = log.turns[0].steps.find((x: any) => x.type === 'model').exchange;
  expect(JSON.stringify(first.request)).toContain('research assistant');
  expect(JSON.stringify(first)).not.toMatch(/sk-[\w-]{20}|Bearer/);
  expect(log.conversation.length).toBeGreaterThan(4);
  expect(log.conversation[0].role).toBe('user');
  expect(JSON.parse(log.conversation[0].content)).toHaveProperty('selected_text');

  // Back to the digest and again to Ask: the chat is kept. New chat clears it.
  await page.getByTestId('tab-digest').click();
  await expect(page.getByTestId('overview')).toBeVisible();
  await page.getByTestId('tab-ask').click();
  await expect(page.getByTestId('ask-turn')).toHaveCount(2);
  await page.getByTestId('ask-new').click();
  await expect(page.getByTestId('ask-turn')).toHaveCount(0);
  await context.close();
});
