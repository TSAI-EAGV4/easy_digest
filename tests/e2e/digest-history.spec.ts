import { expect, test, type Page } from '@playwright/test';
import { apiCalls, FIXTURES, launch, overlay, setSettings, toggle } from './helpers';

test('reopens previous digests and revisits the same URL without a provider call', async () => {
  const { context, sw } = await launch();
  try {
    const url = `${FIXTURES}/article.html`;
    const key = 'cache:00000001';
    const otherKey = 'cache:00000002';
    await sw.evaluate(async ({ key, otherKey, url }) => {
      const performanceViews: Array<{ level: number; reused: boolean }> = [];
      Object.assign(globalThis, { performanceViews });
      chrome.runtime.onMessage.addListener((message) => {
        if (message.type === 'performanceView') performanceViews.push({ level: message.level, reused: message.reused });
      });
      const digest = {
        title: 'Saved sourdough digest', takeaway: 'An older one-line summary.',
        three_bullets: ['Flour', 'Water', 'Time'], overview_short: 'An outline.',
        overview: 'A previously generated summary.', conclusion: '', coverage_note: '',
        points: [{ id: 'p1', heading: 'Time', gist: 'Use time.', summary: 'Fermentation takes time.', detail: 'Fermentation takes time.', source_quote: 'A sourdough starter' }],
      };
      const point = { id: 'p1', blocks: [{ heading: 'Fermentation', text: 'Allow time for fermentation.' }], figures: [], quotes: [] };
      const deep = { 2: { p1: point }, 3: { p1: point } };
      const entry = { url, model: 'gpt-6-luna', deep, createdAt: 2, levelsReady: false, digest };
      await chrome.storage.local.set({
        cacheIndex: { [key]: 2, [otherKey]: 1 },
        [key]: entry,
        [otherKey]: { ...entry, url: url + '?other', createdAt: 1, digest: { ...digest, title: 'Another digest' } },
      });
    }, { key, otherKey, url });

    const revisit = await context.newPage();
    await revisit.goto(url + '#notes');
    await toggle(sw, revisit);
    await expect(revisit.getByTestId('overview')).toHaveText('A previously generated summary.');
    await expect(revisit.getByTestId('model-meta')).toContainText('from cache');
    const zoom = revisit.getByRole('group', { name: 'Digest depth' });
    const levels = zoom.locator('.ed-dot');
    await expect(levels).toHaveCount(5);
    await expect(levels.nth(2)).toHaveAttribute('aria-current', 'true');

    const zoomOut = zoom.getByTestId('zoom-out');
    await zoomOut.click();
    await zoomOut.click();
    await expect(overlay(revisit)).toHaveAttribute('data-level', '-2');
    await expect(zoomOut).toBeDisabled();

    await levels.nth(2).click();
    const zoomIn = zoom.getByTestId('zoom-in');
    await zoomIn.click();
    await zoomIn.click();
    await expect(overlay(revisit)).toHaveAttribute('data-level', '2');
    await expect(zoomIn).toBeDisabled();

    const fresh = await context.newPage();
    await fresh.goto(`${FIXTURES}/short.html?unseen`);
    await fresh.bringToFront();
    await sw.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      await (globalThis as any).easyDigestMenuClick({ menuItemId: 'history-digest' }, tab);
    });
    await expect(overlay(fresh)).toHaveAttribute('data-status', 'idle');
    await fresh.getByTestId('saved-digest').filter({ hasText: 'Saved sourdough digest' }).click();
    await expect(fresh.getByTestId('saved-digest-body').getByTestId('overview')).toHaveText('A previously generated summary.');
    const options = fresh.getByTestId('saved-digest-body').getByRole('combobox').getByRole('option');
    await expect(options).toHaveText(['-2 · Three bullets', '-1 · Outline', '0 · Default', '+1 · Explained', '+2 · Detailed']);

    await expect.poll(() => sw.evaluate(() => (globalThis as unknown as { performanceViews: unknown[] }).performanceViews)).toEqual(
      [-1, -2, 0, 1, 2].map((level) => ({ level, reused: true })),
    );

    await fresh.getByTestId('back-to-digest-history').click();
    const row = fresh.getByRole('listitem').filter({ hasText: 'Saved sourdough digest' });
    await row.getByTestId('delete-saved-digest').click();
    await row.getByTestId('cancel-delete-saved-digest').click();
    await expect(row).toBeVisible();
    await row.getByTestId('delete-saved-digest').click();
    await row.getByTestId('confirm-delete-saved-digest').click();
    await expect(row).toHaveCount(0);
    await expect(fresh.getByTestId('saved-digest')).toContainText('Another digest');
    const stored = await sw.evaluate(async (key) => chrome.storage.local.get(key), key);
    expect(stored).not.toHaveProperty(key);
    expect(await apiCalls(sw)).toBe(0);
  } finally {
    await context.close();
  }
});


test('generates only requested Digest zoom levels, coalesces open tabs, and reuses them after restart', async ({}, testInfo) => {
  const profile = testInfo.outputPath('digest-restart-profile');
  const url = `${FIXTURES}/article.html`;
  const overview = 'Sourdough uses wild yeast and lactic acid bacteria.';
  const outline = 'Wild yeast and bacteria ferment the starter.';
  const explanation = 'The starter ferments as it sits.';
  const choose = (page: Page, name: string) =>
    page.getByRole('group', { name: 'Digest depth' }).getByRole('button', { name: new RegExp(`^Level ${name} ·`) }).click();
  const first = await launch(profile);
  try {
    await setSettings(first.sw, { model: 'gpt-6-luna', apiKeyOverride: 'fixture-only-model-key' });
    await first.sw.evaluate(({ overview, outline, explanation }) => {
      const original = globalThis.fetch.bind(globalThis);
      globalThis.fetch = async (input, init) => {
        if (/^https:\/\/api\.(openai|anthropic)\.com\/.*models$/.test(String(input))) {
          return new Response(null, { status: 204 });
        }
        if (String(input) !== 'https://api.openai.com/v1/responses') return original(input, init);
        const request = JSON.parse(String(init?.body));
        const { name, schema } = request.text.format;
        let output;
        switch (name) {
          case 'easydigest_core':
            await new Promise((resolve) => setTimeout(resolve, 700));
            output = {
              title: 'How sourdough works', overview, conclusion: 'Give fermentation enough time.',
              points: Array.from({ length: schema.properties.points.minItems }, (_, i) => ({
                heading: `Fermentation point ${i + 1}`, summary: 'A starter needs time.',
                source_quote: 'A sourdough starter is a stable community of wild yeasts and lactic acid bacteria.',
              })),
            };
            break;
          case 'easydigest_bullets':
            output = { three_bullets: ['Flour', 'Water', 'Time'] };
            break;
          case 'easydigest_outline':
            output = { overview_short: outline, points: schema.properties.points.items.properties.id.enum.map((id: string) => ({
              id, gist: 'Give the starter time.',
            })) };
            break;
          case 'easydigest_explained':
            await new Promise((resolve) => setTimeout(resolve, 700));
            output = { points: schema.properties.points.items.properties.id.enum.map((id: string) => ({
              id, detail: explanation,
            })) };
            break;
          case 'easydigest_deeper': {
            await new Promise((resolve) => setTimeout(resolve, 700));
            const input = request.input.find((item: { role: string }) => item.role === 'user').content[1].text as string;
            const ids = [...input.matchAll(/p[0-9]+/g)].map(([id]) => id);
            output = { points: ids.map((id) => ({
              id, blocks: [{ heading: 'The fermentation process', text: 'Yeast ferments the dough over time.' }],
              figures: [], quotes: [],
            })) };
            break;
          }
          default:
            return new Response(null, { status: 400 });
        }
        const event = {
          type: 'response.completed',
          response: { output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(output) }] }] },
        };
        return new Response(`data: ${JSON.stringify(event)}\n\n`);
      };
    }, { overview, outline, explanation });

    const page = await first.context.newPage();
    const other = await first.context.newPage();
    await Promise.all([page.goto(url), other.goto(url)]);
    await toggle(first.sw, page);
    await toggle(first.sw, other);
    for (const tab of [page, other]) await expect(tab.getByTestId('overview')).toHaveText(overview);
    expect(await apiCalls(first.sw)).toBe(1);
    // Jump straight to +2. Two tabs share one request, and +1 stays ungenerated.
    await Promise.all([choose(page, '[+]2'), choose(other, '[+]2')]);
    for (const tab of [page, other]) await expect(tab.locator('.ed-blocks').first()).toContainText('The fermentation process');
    expect(await apiCalls(first.sw)).toBe(2);
    await Promise.all([choose(page, '[+]1'), choose(other, '[+]1')]);
    for (const tab of [page, other]) await expect(tab.locator('.ed-point-text').first()).toHaveText(explanation);
    expect(await apiCalls(first.sw)).toBe(3);

    // Jumping straight to -2 must not generate -1.
    await choose(page, '-2');
    await expect(page.getByTestId('bullets').locator('li')).toHaveText(['Flour', 'Water', 'Time']);
    expect(await apiCalls(first.sw)).toBe(4);
    await choose(page, '-1');
    await expect(page.getByTestId('overview')).toHaveText(outline);
    expect(await apiCalls(first.sw)).toBe(5);
    await choose(other, '-1');
    await expect(other.getByTestId('overview')).toHaveText(outline);
    expect(await apiCalls(first.sw)).toBe(5);
  } finally {
    await first.context.close();
  }

  const restarted = await launch(profile);
  try {
    // Guard against contacting a live model even if the cache check regresses.
    await restarted.sw.evaluate(() => {
      const original = globalThis.fetch.bind(globalThis);
      globalThis.fetch = (input, init) => /^https:\/\/api\.(openai|anthropic)\.com\//.test(String(input))
        ? Promise.resolve(new Response(null, { status: init?.method === 'HEAD' ? 204 : 503 }))
        : original(input, init);
    });
    const page = await restarted.context.newPage();
    await page.goto(url);
    await toggle(restarted.sw, page);
    await expect(page.getByTestId('overview')).toHaveText(overview);
    await expect(page.getByTestId('model-meta')).toContainText('from cache');
    await choose(page, '-2');
    await expect(page.getByTestId('bullets').locator('li')).toHaveText(['Flour', 'Water', 'Time']);
    await choose(page, '-1');
    await expect(page.getByTestId('overview')).toHaveText(outline);
    await choose(page, '[+]1');
    await expect(page.locator('.ed-point-text').first()).toHaveText(explanation);
    await choose(page, '[+]2');
    await expect(page.locator('.ed-blocks').first()).toContainText('The fermentation process');
    expect(await apiCalls(restarted.sw)).toBe(0);
  } finally {
    await restarted.context.close();
  }
});
