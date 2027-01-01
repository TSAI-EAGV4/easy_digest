import { expect, test } from '@playwright/test';
import { apiCalls, FIXTURES, launch, setSettings, toggle } from './helpers';

test.skip(!!process.env.EASYDIGEST_AUTH_EMULATOR_URL, 'Uses the local MCP connection in the unconfigured development build.');

test('saves and opens a structured Debate while keeping the library outside the model', async () => {
  const { context, sw } = await launch();
  try {
    await setSettings(sw, { apiKeyOverride: 'local-model-fixture' });
    await sw.evaluate(async () => {
      const { settings } = await chrome.storage.local.get<{ settings: Record<string, unknown> }>('settings');
      await chrome.storage.local.set({ settings: { ...settings, library: 'off' } });
    });
    const question = 'Should bakers ferment sourdough overnight?';
    const source = 'https://baking.example.org/fermentation';
    const quote = 'Cool fermentation gives the dough more time to develop flavor.';
    const articleUrl = `${FIXTURES}/short.html`;
    const comparison = {
      page_side: 'yes',
      page_position: 'Allowing the dough to rest overnight helps the flavor.',
      arguments: ['Longer fermentation gives the yeast more time.'],
      sources: [{
        name: 'Bakers Journal',
        title: 'Cool fermentation',
        url: source,
        side: 'depends',
        position: 'Time and temperature both affect the dough.',
        replies: [{ argument: 1, stance: 'partly', reason: 'Flavor also depends on temperature.', quote }],
      }],
      common_ground: 'Fermentation affects flavor.',
      still_disputed: 'The best timing depends on the dough temperature.',
      left_out: 'The source also discusses room temperature.',
    };
    await sw.evaluate(({ comparison, source, quote }) => {
      const original = globalThis.fetch.bind(globalThis);
      const requests: unknown[] = [];
      (globalThis as any).testResearchRequests = requests;
      const modelRequests: unknown[] = [];
      (globalThis as any).testModelRequests = modelRequests;
      globalThis.fetch = async (input, init) => {
        const url = String(input);
        if (url === 'http://127.0.0.1:8766/mcp') {
          const request = JSON.parse(String(init?.body));
          const { name, arguments: args } = request.params;
          requests.push({ name, args });
          const result = name === 'web_search' && args.query === 'cool sourdough fermentation'
            ? { results: [{ url: source, title: 'Cool fermentation', extract: quote }] }
            : name === 'read_url' && args.url === source ? { url: source, title: 'Cool fermentation', text: quote } : null;
          if (!result) return new Response(null, { status: 400 });
          return Response.json({
            jsonrpc: '2.0', id: request.id,
            result: { content: [{ type: 'text', text: JSON.stringify(result) }] },
          });
        }
        if (url !== 'https://api.openai.com/v1/responses') return original(input, init);
        const body = JSON.parse(String(init?.body));
        let output;
        if (!body.tools?.length) {
          output = [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ topics: [] }) }] }];
        } else {
          const finalTool = body.tools.find((tool: { name: string }) => tool.name === 'give_answer');
          const newDebate = finalTool?.parameters?.required?.includes('comparison') ?? false;
          const message = body.input.findLast((item: { role?: string }) => item.role === 'user');
          modelRequests.push({
            tools: body.tools.map((tool: { name: string }) => tool.name),
            required: finalTool?.parameters?.required,
            question: JSON.parse(message.content),
          });
          const answer = {
            title: newDebate ? 'Debate saved and shown' : 'The source favors flexibility',
            sections: [{ heading: 'Takeaway', body: 'Timing depends on the dough temperature.' }],
            sources: [{ title: 'Cool fermentation', url: source }],
            from_page: true,
            follow_ups: ['How long is enough?', 'How cold is too cold?', 'How should beginners try this?'],
          };
          const suffix = newDebate ? 'new' : 'follow-up';
          const sourceRead = body.input.some((item: { call_id?: string; type?: string }) =>
            item.type === 'function_call_output' && item.call_id === `source-${suffix}`);
          const calls = sourceRead
            ? [{ name: 'give_answer', call_id: `answer-${suffix}`, args: newDebate ? { ...answer, comparison } : answer }]
            : [
              { name: 'web_search', call_id: `search-${suffix}`, args: { query: 'cool sourdough fermentation', num_results: 4 } },
              { name: 'read_url', call_id: `source-${suffix}`, args: { url: newDebate ? source : source + '#quote' } },
            ];
          output = calls.map((call) => ({ type: 'function_call', name: call.name, call_id: call.call_id, arguments: JSON.stringify(call.args) }));
        }
        return new Response(`data: ${JSON.stringify({ type: 'response.completed', response: { output } })}\n\n`);
      };
    }, { comparison, source, quote });

    const page = await context.newPage();
    await page.goto(articleUrl);
    await toggle(sw, page);
    await page.getByTestId('tab-debate').click();
    await expect(page.getByTestId('topics-none')).toBeVisible();
    await page.getByTestId('ask-input').fill(question);
    await page.getByTestId('ask-send').click();
    const stored = () => sw.evaluate(async () => (await chrome.storage.local.get('debateLibrary')).debateLibrary);
    const rendered = page.getByTestId('ask-answer');
    await expect(rendered).toBeVisible();
    await expect(page.frameLocator('[data-testid="debate-frame"]').getByRole('heading', { name: question, exact: true })).toBeVisible();
    await expect(page.getByTestId('ask-turn')).not.toContainText(/Debate saved and shown|Saved to My Debates/i);
    await expect(page.getByTestId('approval')).toHaveCount(0);
    await expect.poll(stored).toMatchObject({ debates: [{ id: 'D-1', question, page_title: 'Opening hours', page_url: articleUrl }] });
    const expectedResearch = [
      { name: 'web_search', args: { query: 'cool sourdough fermentation', num_results: 4 } },
      { name: 'read_url', args: { url: source } },
    ];
    const researched = () => sw.evaluate(() => (globalThis as any).testResearchRequests);
    expect(await researched()).toEqual(expectedResearch);
    const unrelated = 'Should the store change its weekday hours?';
    await sw.evaluate(async (otherQuestion) => {
      const { debateLibrary } = await chrome.storage.local.get<{ debateLibrary: { debates: Array<Record<string, unknown>> } }>('debateLibrary');
      const other = { ...debateLibrary.debates[0], id: 'D-2', question: otherQuestion };
      await chrome.storage.local.set({ debateLibrary: { next_id: 3, debates: [...debateLibrary.debates, other] } });
    }, unrelated);

    await sw.evaluate(async () => {
      const { cacheIndex } = await chrome.storage.local.get<{ cacheIndex?: Record<string, { kind: string }> }>('cacheIndex');
      const topicKeys = Object.keys(cacheIndex ?? {}).filter((key) => cacheIndex?.[key].kind === 'topic');
      await chrome.storage.local.remove(topicKeys);
    });
    const samePage = await context.newPage();
    await samePage.goto(articleUrl);
    await toggle(sw, samePage);
    const callsBeforeRepeat = await apiCalls(sw);
    await samePage.getByTestId('tab-debate').click();
    await expect(samePage.getByTestId('list-saved')).toHaveAttribute('aria-pressed', 'true');
    await expect(samePage.getByTestId('my-debates')).toBeVisible();
    await samePage.getByTestId('ask-input').fill(question.toLowerCase().replace(/[?]$/, ''));
    await samePage.getByTestId('ask-send').click();
    await expect(samePage.frameLocator('[data-testid="debate-frame"]').getByRole('heading', { name: question, exact: true })).toBeVisible();
    expect(await apiCalls(sw)).toBe(callsBeforeRepeat);
    expect(await researched()).toEqual(expectedResearch);

    await samePage.getByTestId('all-debates').click();
    await samePage.getByTestId('list-new').click();
    await expect(samePage.getByTestId('topics-none')).toBeVisible();
    expect(await apiCalls(sw)).toBe(callsBeforeRepeat + 1);
    await samePage.close();

    const secondPage = await context.newPage();
    await secondPage.goto(`${FIXTURES}/short.html?reopen-local-library`);
    const callsBeforeHistory = await apiCalls(sw);
    await secondPage.bringToFront();
    await sw.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      await (globalThis as any).easyDigestMenuClick({ menuItemId: 'history-debate' }, tab);
    });
    await secondPage.getByTestId('saved-debate').filter({ hasText: question }).click();
    await expect(secondPage.frameLocator('[data-testid="debate-frame"]').getByRole('heading', { name: question, exact: true })).toBeVisible();
    await expect(secondPage.getByTestId('ask-turn')).not.toContainText(/Debate saved and shown|Saved to My Debates/i);
    expect(await apiCalls(sw)).toBe(callsBeforeHistory);

    const followUp = 'Why is the source undecided?';
    await secondPage.getByTestId('ask-input').fill(followUp);
    await secondPage.getByTestId('ask-send').click();
    await expect(secondPage.getByTestId('ask-answer').last()).toContainText('The source favors flexibility');
    const sentToModel = await sw.evaluate(() => (globalThis as any).testModelRequests);
    expect(sentToModel).toHaveLength(4);
    expect(await researched()).toEqual(expectedResearch);
    const libraryTools = ['list_debates', 'get_debate', 'save_debate', 'show_debate', 'update_debate', 'delete_debate'];
    for (const request of sentToModel) {
      expect(request.tools).toEqual(expect.arrayContaining(['read_url', 'give_answer']));
      expect(request.tools.filter((name: string) => libraryTools.includes(name))).toEqual([]);
    }
    expect(sentToModel[0].tools).toEqual(expect.arrayContaining(['read_page', 'search_page']));
    expect(sentToModel[2].tools).not.toContain('read_page');
    expect(sentToModel[2].tools).not.toContain('search_page');
    expect(sentToModel[0]).toMatchObject({ required: expect.arrayContaining(['comparison']), question: { new_debate: true } });
    expect(sentToModel[2].required).not.toContain('comparison');
    expect(sentToModel[2].question).toMatchObject({
      question: followUp,
      debate: { question, page_url: articleUrl, arguments: [{ number: 1, text: comparison.arguments[0] }] },
    });
    expect(sentToModel[2].question.debate).not.toHaveProperty('id');
    expect(JSON.stringify(sentToModel[2].question)).not.toContain(unrelated);
    const callsBeforeDelete = await apiCalls(sw);

    await secondPage.getByTestId('all-debates').click();
    const row = secondPage.getByRole('listitem').filter({ hasText: question });
    await row.getByTestId('delete-saved-debate').click();
    await row.getByTestId('cancel-delete-saved-debate').click();
    await expect(row).toBeVisible();
    await row.getByTestId('delete-saved-debate').click();
    await row.getByTestId('confirm-delete-saved-debate').click();
    await expect(row).toHaveCount(0);
    await expect.poll(stored).toMatchObject({ debates: [{ id: 'D-2', question: unrelated }] });
    expect(await apiCalls(sw)).toBe(callsBeforeDelete);
  } finally {
    await context.close();
  }
});
