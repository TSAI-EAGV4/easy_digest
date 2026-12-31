import { expect, test } from '@playwright/test';
import { apiCalls, FIXTURES, launch, overlay, toggle } from './helpers';

test('reopens previous digests and revisits the same URL without a provider call', async () => {
  const { context, sw } = await launch();
  try {
    const url = `${FIXTURES}/article.html`;
    const key = 'cache:00000001';
    const otherKey = 'cache:00000002';
    await sw.evaluate(async ({ key, otherKey, url }) => {
      const digest = {
        title: 'Saved sourdough digest', takeaway: '', three_bullets: [], overview_short: '',
        overview: 'A previously generated summary.', points: [], conclusion: '', coverage_note: '',
      };
      const entry = { url, model: 'gpt-6-luna', deep: {}, createdAt: 2, levelsReady: false, digest };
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
