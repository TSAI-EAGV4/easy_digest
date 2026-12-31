// End-to-end: go back to an earlier chat and continue it, and the reasoning slider.
// Real model. SHOTS=<dir> also saves screenshots.

import { expect, test } from '@playwright/test';
import { FIXTURES, launch, toggle } from './helpers';

const READY = 120_000;

test('earlier chats can be opened and continued; reasoning is medium until moved', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.html`);
  await toggle(sw, page);
  await page.getByTestId('tab-ask').click();
  const effort = page.getByTestId('ask-effort-label');
  const ask = async (q: string, answers: number) => {
    await page.getByTestId('ask-input').fill(q);
    await page.getByTestId('ask-send').click();
    await expect(page.getByTestId('ask-answer')).toHaveCount(answers, { timeout: READY });
  };

  await expect(effort).toHaveText('Medium');
  await page.getByTestId('ask-previous').click();
  await expect(page.getByText('No previous chats yet.')).toBeVisible();
  await page.getByTestId('ask-previous').click();
  await ask('How hot should the oven be? Reply in one sentence.', 1);
  await page.getByTestId('ask-effort').press('ArrowLeft');
  await expect(effort).toHaveText('Low');

  // A new chat starts at medium; the first one is under "Previous chats", also after a reload.
  await page.getByTestId('ask-new').click();
  await expect(page.getByTestId('ask-turn')).toHaveCount(0);
  await expect(effort).toHaveText('Medium');
  await toggle(sw, page);
  await page.reload();
  await toggle(sw, page);
  await page.getByTestId('tab-ask').click();
  await page.getByTestId('ask-previous').click();
  await expect(page.getByTestId('previous-chat')).toHaveCount(1);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/chats.png` });
  await page.getByTestId('previous-chat').click();
  await expect(page.getByTestId('ask-turn')).toContainText('How hot should the oven be?');
  await expect(effort).toHaveText('Low');

  // It continues with its history, at its own reasoning level.
  await ask('Which question did I ask you just before this one?', 2);
  await expect(page.getByTestId('ask-answer').last()).toContainText(/oven|hot/i);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/chats-open.png` });
  await page.getByTestId('view-behind').click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('ask-download').click()]);
  const log = JSON.parse(await (await download.createReadStream()).toArray().then((b) => Buffer.concat(b).toString()));
  const last = log.turns[1].steps.find((s: any) => s.type === 'model').exchange.request;
  expect(last.reasoning.effort).toBe('low');
  expect(last.previous_response_id).toBeTruthy();
  await context.close();
});
