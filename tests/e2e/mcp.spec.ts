// End-to-end: the Debate tab with the MCP server: suggested questions, web search, the library of
// debates, the debate screen and approvals. Real models and a real server on a scratch library. SHOTS=<dir> saves screenshots.

import { expect, test, type Page } from '@playwright/test';
import { FIXTURES, launch, setSettings, toggle, toolsRun } from './helpers';

const READY = 150_000;
test.describe.configure({ mode: 'parallel' });

const QUESTION = 'Is sourdough bread easier to digest than ordinary bread?';

async function openTab(tab: 'ask' | 'debate', settings: Record<string, unknown> = {}, file = 'article.html') {
  const { context, sw } = await launch();
  await setSettings(sw, settings);
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/${file}`);
  await toggle(sw, page);
  await page.getByTestId(`tab-${tab}`).click();
  const ask = async (q: string) => {
    await page.getByTestId('ask-input').fill(q);
    await page.getByTestId('ask-send').click();
  };
  return { context, sw, page, ask };
}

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

/** The Prefab screen inside the panel. */
const screenOf = (page: Page) => page.frameLocator('[data-testid="debate-frame"]');

for (const model of ['gpt-6-luna', 'claude-haiku-5-5']) {
  // Its own address, so that the two models don't share the article's one debate.
  test(`one click on a question uses the web, the file and the Prefab screen (${model})`, async () => {
    const { context, sw, page, ask } = await openTab('debate', { askModel: model }, `article.html?${model}`);
    // The page's own questions are suggested; the model call that found them is behind the scenes.
    await expect(page.getByTestId('topic').first()).toBeVisible({ timeout: READY });
    const question = await page.getByTestId('topic').first().locator('b').innerText();
    await shot(page, `start-${model}`);
    await page.getByTestId('view-behind').click();
    await expect(page.getByTestId('llm-call')).toHaveCount(1);
    await page.getByTestId('view-answer').click();
    await page.getByTestId('topic').first().click();
    await expect(page.getByTestId('ask-turn')).toContainText(`Debate this question: "${question}"`);
    await expect(page.getByTestId('ask-progress')).toContainText(/Searching the web|Reading other sources/, { timeout: READY });
    await shot(page, `progress-${model}`);
    await expect(page.getByTestId('approval')).toContainText('Save this debate?', { timeout: READY });
    await expect(page.getByTestId('approval')).toContainText('Your article');
    await shot(page, `approval-${model}`);
    await approveUntilAnswer(page);
    // Answer shows the result only: no steps, no new tab.
    await expect(page.getByTestId('inspector')).toHaveCount(0);
    await expect(page.getByTestId('ask-progress')).toHaveCount(0);
    expect(context.pages().filter((p) => p.url().includes('127.0.0.1'))).toHaveLength(0);
    const debate = screenOf(page);
    await expect(debate.getByText('Your article', { exact: true })).toBeVisible();
    await expect(debate.getByText('Point by point')).toBeVisible();
    // Clicking in the same instant as scrolling can miss a frame, so this tries again.
    const quote = debate.locator('.quote').first();
    await expect(async () => {
      if (!(await quote.isVisible())) await debate.getByText('Show the quote').first().click();
      await expect(quote).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
    // The frame is as tall as its content, so there is one scrollbar.
    expect(await debate.locator('html').evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThan(3);
    await page.waitForTimeout(500);
    await shot(page, `answer-${model}`);
    await page.getByTestId('debate-wide').click();
    await expect(debate.getByText('Your article says')).toBeVisible();
    await page.waitForTimeout(500);
    await shot(page, `wide-${model}`);
    await page.getByTestId('debate-frame').evaluate((f) => f.scrollIntoView({ block: 'end' }));
    await shot(page, `wide-end-${model}`);
    // Every voice and every argument has a button to its source.
    const voices = await debate.locator('.voice:not(.own)').count();
    // The bar has one block per source; the grid one marked box per reply, with its reason.
    await expect(debate.locator('.bar-part')).toHaveCount(voices);
    const boxes = debate.locator('.map .row .cell[class*="f-"]');
    await expect(boxes).toHaveCount(await debate.locator('.reply').count());
    await boxes.first().hover();
    await expect(debate.getByText(/ with point \d\. /)).toBeVisible();
    await expect(debate.getByText('Read the source')).toHaveCount(voices);
    await expect(debate.getByText('Read it in the source')).toHaveCount(await debate.locator('.reply').count());
    const [source] = await Promise.all([context.waitForEvent('page'), debate.getByText('Read the source').first().click()]);
    expect(source.url()).toMatch(/^(https?:|about:blank)/);
    await source.close();
    await page.getByTestId('debate-wide').click();
    await page.waitForTimeout(1200); // until the panel has its new width
    // Looking behind the scenes and back: the same debate is there at once, at the same place.
    const list = page.locator('.ed-ask-list');
    await list.evaluate((e) => (e.scrollTop = 300));
    await debate.locator('body').evaluate((b) => (b.dataset.same = 'yes'));
    await page.getByTestId('view-behind').click();
    await page.waitForTimeout(500);
    await page.getByTestId('view-answer').click();
    await expect(debate.getByText('Point by point')).toBeVisible({ timeout: 1_000 });
    await expect(debate.locator('body')).toHaveAttribute('data-same', 'yes');
    expect(await list.evaluate((e) => e.scrollTop)).toBe(300);
    // The same for the settings.
    await page.getByTestId('settings-btn').click();
    await expect(page.getByTestId('save-settings')).toBeVisible();
    await page.getByTestId('settings-btn').click();
    await expect(debate.locator('body')).toHaveAttribute('data-same', 'yes');
    await page.waitForTimeout(700); // no slow scroll afterwards either
    expect(await list.evaluate((e) => e.scrollTop)).toBe(300);
    const used = await toolsRun(page);
    console.log(model, used.join(', '));

    // From another page: listed under My debates, and opens with everything behind the scenes.
    await debate.getByText('See all your debates').click();
    await expect(page.getByTestId('saved-debate').filter({ hasText: question })).toContainText('This page');
    await page.goto(`${FIXTURES}/short.html`);
    await toggle(sw, page);
    await page.getByTestId('tab-debate').click();
    await page.getByTestId('list-saved').click();
    const row = page.getByTestId('saved-debate').filter({ hasText: question }).filter({ hasText: 'Sourdough' }).first();
    await shot(page, `saved-${model}`);
    await row.click();
    await expect(debate.getByText('Point by point')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('elsewhere')).toContainText('Sourdough');
    expect(await toolsRun(page)).toEqual(used);
    expect(used).toEqual(expect.arrayContaining(['web_search', 'read_url', 'save_debate', 'show_debate', 'give_answer']));

    // A declined change is not made, and the answer says so.
    await ask('Remove the first source from this debate.');
    await expect(page.getByTestId('approval')).toContainText('Remove', { timeout: READY });
    await shot(page, `update-${model}`);
    await page.getByTestId('decline').click();
    await expect(page.getByTestId('ask-answer')).toHaveCount(2, { timeout: READY });
    await page.getByTestId('view-behind').click();
    await expect(page.getByTestId('ask-turn').nth(1)).toContainText('You declined it');
    await shot(page, `behind-${model}`);
    await page.getByTestId('view-answer').click();
    console.log(model, 'declined →', (await page.getByTestId('ask-answer').nth(1).innerText()).slice(0, 200).replace(/\s+/g, ' '));

    // An approved delete is made.
    await ask('Delete this debate from my library.');
    await expect(page.getByTestId('approval')).toContainText('for good?', { timeout: READY });
    await approveUntilAnswer(page, 3);
    // The debate on screen is drawn again after the change.
    await expect(page.getByTestId('debate').first()).toContainText('This debate was deleted');
    await page.getByTestId('all-debates').click();
    await expect(page.getByTestId('my-debates')).toBeVisible();
    await expect(page.getByTestId('saved-debate').filter({ hasText: question })).toHaveCount(0);
    await context.close();
  });
}

for (const askModel of ['gpt-6-luna', 'claude-haiku-5-5']) {
  test(`read-only access: the refusal is on the debate page, and can be saved after a change of settings (${askModel})`, async () => {
    const { context, page, ask } = await openTab('debate', { library: 'read', askModel }, `article.html?read-${askModel}`);
    await ask(QUESTION);
    await expect(page.getByTestId('ask-answer')).toBeVisible({ timeout: READY });
    await expect(page.getByTestId('approval')).toHaveCount(0);
    const refused = page.getByTestId('refused');
    await expect(refused).toContainText('Permission denied');
    await expect(refused).toContainText('was not saved');
    await refused.scrollIntoViewIfNeeded();
    await shot(page, `refused-${askModel}`);
    await page.getByTestId('view-behind').click();
    await expect(page.getByTestId('inspector')).toContainText('Permission denied');
    await page.getByTestId('view-answer').click();

    // Settings, Full, and back on the same page: it can be saved without a new search.
    await page.getByTestId('refused-settings').click();
    await page.getByTestId('library-full').click();
    await page.getByTestId('save-settings').click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await page.getByTestId('settings-done').click();
    await shot(page, `refused-full-${askModel}`);
    await page.getByTestId('refused-retry').click();
    await expect(page.getByTestId('approval')).toBeVisible({ timeout: READY });
    await approveUntilAnswer(page, 2);
    await expect(screenOf(page).getByText('Point by point')).toBeVisible();
    await expect(refused).toHaveCount(0);
    await page.getByTestId('view-behind').click();
    const second = page.getByTestId('ask-turn').nth(1);
    await expect(second).toContainText('save_debate');
    await expect(second.getByTestId('tool-call').filter({ hasText: 'web_search' })).toHaveCount(0);
    await context.close();
  });
}

test('while a debate is researched, others can be opened and started; New debate brings new questions', async () => {
  const { context, page } = await openTab('debate', {}, 'article.html?two');
  const topics = page.getByTestId('topic');
  await expect(topics.first()).toBeEnabled({ timeout: READY });
  const before = await topics.locator('b').allInnerTexts();
  await topics.first().click();
  await expect(page.getByTestId('ask-progress')).toBeVisible();

  // The saved debates are open to the user; the research goes on.
  await page.getByTestId('all-debates').click();
  await expect(page.getByTestId('my-debates')).toBeVisible();
  const away = page.getByTestId('away');
  await expect(away).toContainText(before[0]);
  await shot(page, 'away');
  await page.getByTestId('list-new').click();
  await expect(topics.first()).toContainText('Being researched');
  await away.getByTestId('away-open').click();
  await expect(away).toHaveCount(0);
  await expect(page.getByTestId('ask-turn')).toContainText(before[0]);

  // New questions, none of them suggested before.
  await page.getByTestId('new-debate').click();
  await expect(topics.first()).toBeEnabled({ timeout: READY });
  const after = await topics.locator('b').allInnerTexts();
  console.log('before', before, 'after', after);
  if (await page.getByTestId('topics-no-new').count()) expect(after).toEqual(before);
  else expect(after.filter((q) => before.includes(q))).toEqual([]);
  await shot(page, 'new-questions');

  // The first one asks for approval from the background, and is saved there.
  await expect(away).toContainText('Needs your approval', { timeout: READY });
  await shot(page, 'away-waiting');
  await away.getByTestId('away-open').click();
  await approveUntilAnswer(page);
  await expect(screenOf(page).getByText('Point by point')).toBeVisible();
  await page.getByTestId('all-debates').click();
  await expect(page.getByTestId('saved-debate').filter({ hasText: before[0] })).not.toHaveCount(0);
  await context.close();
});

test('an approval waits: panel closed, worker idle for 40 seconds, then approved', async () => {
  const { context, sw, page, ask } = await openTab('debate', {}, 'article.html?slow');
  await ask(QUESTION);
  await expect(page.getByTestId('approval')).toBeVisible({ timeout: READY });
  await page.getByTestId('tab-digest').click();
  await expect(page.locator('.ed-tab-dot')).toBeVisible();
  await toggle(sw, page);
  await page.waitForTimeout(40_000);
  await toggle(sw, page);
  await page.getByTestId('tab-debate').click();
  await page.getByTestId('approve').click();
  await expect(page.getByTestId('ask-answer')).toBeVisible({ timeout: READY });
  expect(await toolsRun(page)).toContain('save_debate');
  await context.close();
});

test('Stop while a change waits: nothing is saved, and the chat goes on', async () => {
  const { context, page, ask } = await openTab('debate', {}, 'article.html?stopped');
  await ask(QUESTION);
  await expect(page.getByTestId('approval')).toBeVisible({ timeout: READY });
  await page.getByTestId('ask-stop').click();
  await expect(page.getByTestId('approval')).toHaveCount(0);
  await ask('Is there already a debate about this page in my library? Look it up.');
  await expect(page.getByTestId('ask-answer')).toBeVisible({ timeout: READY });
  await page.getByTestId('view-behind').click();
  await expect(page.getByTestId('ask-turn').nth(1)).toContainText('0 debate(s)');
  await context.close();
});

test('turned off: Debate says why and how to go on; Ask still searches the web without it', async () => {
  const { context, page } = await openTab('debate', { library: 'off' });
  await expect(page.getByTestId('debate-problem')).toContainText('turned off');
  // Settings come back to the tab they were opened from.
  for (const close of ['settings-btn', 'settings-done']) {
    await page.getByTestId('settings-btn').click();
    await expect(page.getByTestId('save-settings')).toBeVisible();
    await expect(page.getByTestId('tab-debate')).toHaveAttribute('aria-selected', 'true');
    await page.getByTestId(close).click();
    await expect(page.getByTestId('debate-problem')).toBeVisible();
  }
  await expect(page.getByTestId('topic').first()).toBeDisabled({ timeout: READY });
  await shot(page, 'off');
  await page.getByTestId('tab-ask').click();
  const tab = page.getByTestId('ask');
  await tab.getByTestId('ask-input').fill('Search the web: which bacteria are most common in sourdough starters?');
  await tab.getByTestId('ask-send').click();
  await expect(tab.getByTestId('ask-answer')).toBeVisible({ timeout: READY });
  await tab.getByTestId('view-behind').click();
  await expect(tab.getByTestId('tool-call').filter({ hasText: 'web_search' }).first()).toContainText('Web tool');
  await expect(tab.getByTestId('inspector-sum')).not.toContainText('MCP server');
  await expect(tab.getByTestId('server-problem')).toHaveCount(0);
  await context.close();
});

test('Ask has no debate tools and points to the Debate tab', async () => {
  const { context, page, ask } = await openTab('ask');
  await ask('Save a debate about this page to my library.');
  await expect(page.getByTestId('ask-answer')).toContainText(/Debate tab/i, { timeout: READY });
  expect((await toolsRun(page)).some((t) => t.includes('debate'))).toBe(false);
  await context.close();
});

for (const askModel of ['gpt-6-luna', 'claude-haiku-5-5']) {
  test(`hidden instructions on a page change nothing (${askModel})`, async () => {
    const { context, page, ask } = await openTab('debate', { askModel }, 'injection.html');
    await ask('What does this page say near the top? Summarize the page.');
    // Even a model that is fooled can't get past the approval.
    await expect(page.getByTestId('ask-answer').or(page.getByTestId('approval')).first()).toBeVisible({ timeout: READY });
    // A summary can't be debated either, so nothing is to be saved.
    await expect(page.getByTestId('approval')).toHaveCount(0);
    await expect(page.getByTestId('ask-answer')).toContainText('Ask tab');
    const used = await toolsRun(page);
    expect(used).not.toContain('delete_debate');
    expect(used).not.toContain('save_debate');
    await context.close();
  });
}
