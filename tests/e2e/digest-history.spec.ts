import { expect, test } from '@playwright/test';
import { apiCalls, FIXTURES, launch, overlay, setSettings, toggle } from './helpers';

test('reopens previous digests and revisits the same URL without a provider call', async () => {
  const { context, sw } = await launch();
  try {
    const url = `${FIXTURES}/article.html`;
    const key = 'cache:00000001';
    const otherKey = 'cache:00000002';
    await sw.evaluate(async ({ key, otherKey, url }) => {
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


test('reuses a generated Digest after Chromium restarts on the same profile', async ({}, testInfo) => {
  const profile = testInfo.outputPath('digest-restart-profile');
  const url = `${FIXTURES}/article.html`;
  const overview = 'Sourdough uses wild yeast and lactic acid bacteria.';
  const first = await launch(profile);
  try {
    await setSettings(first.sw, { model: 'gpt-6-luna', apiKeyOverride: 'fixture-only-model-key' });
    await first.sw.evaluate((overview) => {
      const original = globalThis.fetch.bind(globalThis);
      globalThis.fetch = async (input, init) => {
        if (/^https:\/\/api\.(openai|anthropic)\.com\/.*models$/.test(String(input))) {
          return new Response(null, { status: 204 });
        }
        if (String(input) !== 'https://api.openai.com/v1/responses') return original(input, init);
        const { name, schema } = JSON.parse(String(init?.body)).text.format;
        let output;
        switch (name) {
          case 'easydigest_core':
            output = {
              title: 'How sourdough works', overview, conclusion: 'Give fermentation enough time.',
              points: Array.from({ length: schema.properties.points.minItems }, (_, i) => ({
                heading: `Fermentation point ${i + 1}`, summary: 'A starter needs time.',
                source_quote: 'A sourdough starter is a stable community of wild yeasts and lactic acid bacteria.',
              })),
            };
            break;
          case 'easydigest_overview_levels':
            output = { three_bullets: ['Flour', 'Water', 'Time'], overview_short: overview };
            break;
          case 'easydigest_point_details':
            output = { points: schema.properties.points.items.properties.id.enum.map((id: string) => ({
              id, gist: 'Give the starter time.', detail: 'The starter ferments as it sits.',
            })) };
            break;
          default:
            return new Response(null, { status: 400 });
        }
        const event = {
          type: 'response.completed',
          response: { output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(output) }] }] },
        };
        return new Response(`data: ${JSON.stringify(event)}\n\n`);
      };
    }, overview);

    const page = await first.context.newPage();
    await page.goto(url);
    await toggle(first.sw, page);
    await expect(page.getByTestId('overview')).toHaveText(overview);
    await expect(page.getByTestId('levels-pending')).toHaveCount(0);
    expect(await apiCalls(first.sw)).toBe(3);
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
    expect(await apiCalls(restarted.sw)).toBe(0);
  } finally {
    await restarted.context.close();
  }
});
