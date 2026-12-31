import { expect, test } from '@playwright/test';
import { apiCalls, FIXTURES, launch, setSettings, toggle } from './helpers';

test.skip(!!process.env.EASYDIGEST_AUTH_EMULATOR_URL, 'Uses the local MCP connection in the unconfigured development build.');

test('automatically saves Debate in Chrome despite a retired library setting', async () => {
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
    const draft = {
      question,
      page_title: 'An article about sourdough',
      page_url: `${FIXTURES}/short.html`,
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
    await sw.evaluate(({ draft, source, quote }) => {
      const original = globalThis.fetch.bind(globalThis);
      const requests: unknown[] = [];
      (globalThis as any).testResearchRequests = requests;
      let turn = 0;
      globalThis.fetch = async (input, init) => {
        const url = String(input);
        if (url === 'http://127.0.0.1:8766/mcp') {
          const request = JSON.parse(String(init?.body));
          const { name, arguments: args } = request.params;
          requests.push({ name, args });
          if (name !== 'read_url' || args.url !== source) return new Response(null, { status: 400 });
          return Response.json({
            jsonrpc: '2.0', id: request.id,
            result: { content: [{ type: 'text', text: JSON.stringify({ url: source, title: 'Cool fermentation', text: quote }) }] },
          });
        }
        if (url !== 'https://api.openai.com/v1/responses') return original(input, init);
        const body = JSON.parse(String(init?.body));
        let output;
        if (!body.tools?.length) {
          output = [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ topics: [] }) }] }];
        } else {
          const answer = {
            title: 'Debate saved and shown',
            sections: [{ heading: 'Done', body: 'Saved to My Debates' }],
            sources: [{ title: 'Cool fermentation', url: source }],
            from_page: true,
            follow_ups: ['How long is enough?', 'How cold is too cold?', 'How should beginners try this?'],
          };
          const calls = [
            ['read_url', { url: source }],
            ['save_debate', draft],
            ['show_debate', { debate_id: 'D-1' }],
            ['give_answer', answer],
          ] as const;
          const [name, args] = calls[Math.min(turn++, calls.length - 1)];
          output = [{ type: 'function_call', name, call_id: 'fixture-' + turn, arguments: JSON.stringify(args) }];
        }
        return new Response(`data: ${JSON.stringify({ type: 'response.completed', response: { output } })}\n\n`);
      };
    }, { draft, source, quote });

    const page = await context.newPage();
    await page.goto(draft.page_url);
    await toggle(sw, page);
    await page.getByTestId('tab-debate').click();
    await page.getByTestId('ask-input').fill(question);
    await page.getByTestId('ask-send').click();
    const stored = () => sw.evaluate(async () => (await chrome.storage.local.get('debateLibrary')).debateLibrary);
    const rendered = page.getByTestId('ask-answer');
    await expect(rendered).toBeVisible();
    await expect(page.frameLocator('[data-testid="debate-frame"]').getByRole('heading', { name: question, exact: true })).toBeVisible();
    await expect(page.getByTestId('ask-turn')).not.toContainText(/Debate saved and shown|Saved to My Debates/i);
    await expect(page.getByTestId('approval')).toHaveCount(0);
    await expect.poll(stored).toMatchObject({ debates: [{ id: 'D-1', question }] });
    expect(await sw.evaluate(() => (globalThis as any).testResearchRequests)).toEqual([{ name: 'read_url', args: { url: source } }]);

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
    await secondPage.getByTestId('all-debates').click();
    const row = secondPage.getByRole('listitem').filter({ hasText: question });
    await row.getByTestId('delete-saved-debate').click();
    await row.getByTestId('cancel-delete-saved-debate').click();
    await expect(row).toBeVisible();
    await row.getByTestId('delete-saved-debate').click();
    await row.getByTestId('confirm-delete-saved-debate').click();
    await expect(row).toHaveCount(0);
    await expect.poll(stored).toMatchObject({ debates: [] });
    expect(await apiCalls(sw)).toBe(callsBeforeHistory);
  } finally {
    await context.close();
  }
});
