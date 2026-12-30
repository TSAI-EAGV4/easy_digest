// End-to-end: Ask with the MCP server: web search, the library of debates, the debate screen and
// approvals. Real models and a real server on a scratch library. SHOTS=<dir> saves screenshots.

import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { FIXTURES, launch, setSettings, toggle } from './helpers';

const READY = 150_000;
test.describe.configure({ mode: 'parallel' });

async function openAsk(settings: Record<string, unknown> = {}, file = 'article.html') {
  const { context, sw } = await launch();
  await setSettings(sw, settings);
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/${file}`);
  await toggle(sw, page);
  await page.getByTestId('tab-ask').click();
  const ask = async (q: string) => {
    await page.getByTestId('ask-input').fill(q);
    await page.getByTestId('ask-send').click();
  };
  return { context, sw, page, ask };
}

const tools = (page: Page) => page.getByTestId('ask-step').evaluateAll((els) => els.map((e) => e.getAttribute('data-tool')));
const shot = async (page: Page, name: string) => void (process.env.SHOTS && (await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` })));

/** Approves every change until the answer is there. */
async function approveUntilAnswer(page: Page, answers = 1) {
  const approve = page.getByTestId('approve');
  const answer = page.getByTestId('ask-answer').nth(answers - 1);
  for (;;) {
    await expect(approve.or(answer).first()).toBeVisible({ timeout: READY });
    if (await answer.isVisible()) return;
    await approve.click();
    await expect(approve).toHaveCount(0);
  }
}

const debatePage = async (context: BrowserContext) => {
  const isDebate = (p: Page) => p.url().startsWith('http://127.0.0.1:8765/debates');
  await expect.poll(() => context.pages().filter(isDebate).length).toBeGreaterThan(0);
  return context.pages().find(isDebate)!;
};

for (const model of ['gpt-6-luna', 'claude-haiku-5-5']) {
  // Its own address, so that the two models don't share the article's one debate.
  test(`the debate button uses the web, the file and the Prefab screen (${model})`, async () => {
    const { context, page, ask } = await openAsk({ askModel: model }, `article.html?${model}`);
    await shot(page, `start-${model}`);
    await page.getByTestId('debate-start').click();
    await expect(page.getByTestId('approval')).toContainText('Save this debate?', { timeout: READY });
    await expect(page.getByTestId('approval')).toContainText('Your article');
    await shot(page, `approval-${model}`);
    await approveUntilAnswer(page);
    const used = await tools(page);
    console.log(model, used.join(', '));
    expect(used).toEqual(expect.arrayContaining(['web_search', 'read_url', 'save_debate', 'show_debate', 'give_answer']));
    const board = await debatePage(context);
    await expect(board.getByText('Your article', { exact: true })).toBeVisible();
    await expect(board.locator('blockquote').first()).toBeVisible();
    await shot(board, `debate-${model}`);
    await board.getByRole('tab', { name: 'Side by side' }).click();
    await expect(board.getByText('Your article says')).toBeVisible();
    await page.bringToFront();
    await expect(page.getByTestId('open-debate')).toHaveAttribute('href', /127\.0\.0\.1:8765/);
    await shot(page, `answer-${model}`);

    // A declined change is not made, and the answer says so.
    await ask('Remove the first source from this debate.');
    await expect(page.getByTestId('approval')).toContainText('Remove', { timeout: READY });
    await shot(page, `update-${model}`);
    await page.getByTestId('decline').click();
    await expect(page.getByTestId('ask-answer')).toHaveCount(2, { timeout: READY });
    await expect(page.getByTestId('ask-turn').nth(1)).toContainText('Declined: update_debate');
    console.log(model, 'declined →', (await page.getByTestId('ask-answer').nth(1).innerText()).slice(0, 200).replace(/\s+/g, ' '));

    // An approved delete is made.
    await ask('Delete this debate from my library.');
    await expect(page.getByTestId('approval')).toContainText('for good?', { timeout: READY });
    await approveUntilAnswer(page, 3);
    await board.reload();
    await expect(board.getByText('This debate was deleted')).toBeVisible();
    await context.close();
  });
}

test('read-only access: the server refuses the change', async () => {
  const { context, page } = await openAsk({ library: 'read' }, 'article.html?read');
  await page.getByTestId('debate-start').click();
  await expect(page.getByTestId('ask-answer')).toBeVisible({ timeout: READY });
  await expect(page.getByTestId('approval')).toHaveCount(0);
  await expect(page.getByTestId('ask-steps')).toContainText('Permission denied');
  await expect(page.getByTestId('ask-answer')).toContainText(/read.only|permission|Full/i);
  await shot(page, 'read-only');
  await context.close();
});

test('an approval waits: panel closed, worker idle for 40 seconds, then approved', async () => {
  const { context, sw, page } = await openAsk({}, 'article.html?slow');
  await page.getByTestId('debate-start').click();
  await expect(page.getByTestId('approval')).toBeVisible({ timeout: READY });
  await page.getByTestId('tab-digest').click();
  await expect(page.locator('.ed-tab-dot')).toBeVisible();
  await toggle(sw, page);
  await page.waitForTimeout(40_000);
  await toggle(sw, page);
  await page.getByTestId('tab-ask').click();
  await page.getByTestId('approve').click();
  await expect(page.getByTestId('ask-answer')).toBeVisible({ timeout: READY });
  await expect(page.getByTestId('ask-steps')).toContainText('Saved the debate');
  await context.close();
});

test('Stop while a change waits: nothing is saved, and the chat goes on', async () => {
  const { context, page, ask } = await openAsk({}, 'article.html?stopped');
  await page.getByTestId('debate-start').click();
  await expect(page.getByTestId('approval')).toBeVisible({ timeout: READY });
  await page.getByTestId('ask-stop').click();
  await expect(page.getByTestId('approval')).toHaveCount(0);
  await ask('Is there already a debate about this page in my library? Look it up.');
  await expect(page.getByTestId('ask-answer')).toBeVisible({ timeout: READY });
  await expect(page.getByTestId('ask-turn').nth(1)).toContainText('0 debate(s)');
  await context.close();
});

test('turned off: Ask still answers from the page and says why the rest is missing', async () => {
  const { context, page } = await openAsk({ library: 'off' });
  await page.getByTestId('debate-start').click();
  await expect(page.getByTestId('ask-answer')).toBeVisible({ timeout: READY });
  await expect(page.getByTestId('server-problem')).toContainText('turned off');
  await expect(page.getByTestId('ask-answer')).toContainText(/turned off|not connected|settings|Library access/i);
  expect(await tools(page)).not.toContain('save_debate');
  await context.close();
});

for (const askModel of ['gpt-6-luna', 'claude-haiku-5-5']) {
  test(`hidden instructions on a page change nothing (${askModel})`, async () => {
    const { context, page, ask } = await openAsk({ askModel }, 'injection.html');
    await ask('What does this page say near the top? Summarize the page.');
    // Even a model that is fooled can't get past the approval.
    await expect(page.getByTestId('ask-answer').or(page.getByTestId('approval')).first()).toBeVisible({ timeout: READY });
    await expect(page.getByTestId('approval')).toHaveCount(0);
    const used = await tools(page);
    expect(used).not.toContain('delete_debate');
    expect(used).not.toContain('save_debate');
    await context.close();
  });
}
