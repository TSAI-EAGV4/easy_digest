// End-to-end: error states, short pages, restricted pages and settings.

import { expect, test } from '@playwright/test';
import type { ResponseMap } from '../../src/shared/messages';
import { activeBadge, apiCalls, FIXTURES, launch, overlay, toggle } from './helpers';

test('failed key replacement keeps the saved key and a Digest authentication error opens setup', async () => {
  const { context, sw } = await launch();
  await sw.evaluate(() => {
    const original = globalThis.fetch.bind(globalThis);
    globalThis.fetch = async (input, init) => {
      if (String(input) !== 'https://api.openai.com/v1/responses') return original(input, init);
      if (JSON.parse(String(init?.body)).text?.format?.name !== 'easydigest_connection_check') {
        return new Response(null, { status: 401 });
      }
      if (new Headers(init?.headers).get('authorization') !== 'Bearer temporary-fixture-key') {
        return new Response(null, { status: 401 });
      }
      const event = {
        type: 'response.completed',
        response: { output: [{ type: 'message', content: [{ type: 'output_text', text: '{"ok":true}' }] }] },
      };
      return new Response(`data: ${JSON.stringify(event)}\n\n`);
    };
  });
  const options = await context.newPage();
  await options.goto(`chrome-extension://${new URL(sw.url()).host}/options.html`);
  const key = options.getByTestId('key-input');
  const keyAction = options.getByTestId('test-model-key');
  await expect(keyAction).toBeDisabled();
  await key.fill('temporary-fixture-key');
  await expect(keyAction).toHaveText('Test and save key');
  await keyAction.click();
  await expect(options.getByText('OpenAI API key saved.')).toBeVisible();
  await expect(keyAction).toHaveText('Test key');

  await key.fill('rejected-replacement-key');
  await keyAction.click();
  await expect(options.getByRole('alert')).toContainText('mistyped');
  await options.reload();
  await expect(key).toHaveAttribute('placeholder', 'Key saved on this device');
  await expect(keyAction).toHaveText('Test key');
  await keyAction.click();
  await expect(options.getByText('OpenAI API key works with this model.')).toBeVisible();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.html`);
  await toggle(sw, page);
  const ov = overlay(page);
  await expect(ov).toHaveAttribute('data-status', 'error', { timeout: 60_000 });
  await expect(page.getByTestId('notice')).toContainText('rejected');
  await page.getByTestId('open-settings').click();
  const setup = page.frameLocator('[data-testid="setup-frame"]');
  await expect(setup.getByRole('heading', { name: 'Set up your model' })).toBeVisible();
  await expect(page.getByTestId('key-input')).toHaveCount(0);
  await options.getByTestId('remove-model-key').click();
  await expect(options.getByText('OpenAI API key removed.')).toBeVisible();
  await context.close();
});

test('first-use model setup returns to the open Digest', async () => {
  const { context, sw } = await launch();
  try {
    const key = 'local-test-key-for-digest-recovery';
    await sw.evaluate((key) => {
      const original = globalThis.fetch.bind(globalThis);
      globalThis.fetch = async (input, init) => {
        if (String(input) !== 'https://api.openai.com/v1/responses') return original(input, init);
        if (new Headers(init?.headers).get('authorization') !== `Bearer ${key}`) {
          return new Response(null, { status: 401 });
        }
        const { name, schema } = JSON.parse(String(init?.body)).text.format;
        if (name === 'easydigest_connection_check') {
          const event = {
            type: 'response.completed',
            response: { output: [{ type: 'message', content: [{ type: 'output_text', text: '{"ok":true}' }] }] },
          };
          return new Response(`data: ${JSON.stringify(event)}\n\n`);
        }
        if (name !== 'easydigest_core') return new Response(null, { status: 400 });
        const digest = {
          title: 'Digest after saving the key',
          overview: 'The open reading panel picked up the saved key.',
          conclusion: 'The reading page stayed open.',
          points: Array.from({ length: schema.properties.points.minItems }, (_, i) => ({
            heading: `Fermentation point ${i + 1}`,
            summary: 'A starter needs time.',
            source_quote: 'A sourdough starter is a stable community of wild yeasts and lactic acid bacteria.',
          })),
        };
        const event = {
          type: 'response.completed',
          response: { output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(digest) }] }] },
        };
        return new Response(`data: ${JSON.stringify(event)}\n\n`);
      };
    }, key);

    const page = await context.newPage();
    await page.goto(`${FIXTURES}/article.html`);
    await toggle(sw, page);
    await expect(page.getByTestId('notice')).toContainText('Add your API key');
    expect(await apiCalls(sw)).toBe(0);

    await expect(page.getByTestId('tab-digest')).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: 'Set up EasyDigest' }).click();
    await expect(page.getByRole('tab', { name: 'Settings' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('tab-digest')).toHaveAttribute('aria-selected', 'false');
    const settings = page.frameLocator('[data-testid="setup-frame"]');
    await expect(settings.getByRole('heading', { name: 'Set up your model' })).toBeVisible();
    const input = settings.getByTestId('key-input');
    const testKey = settings.getByTestId('test-model-key');
    await expect(testKey).toBeDisabled();
    await input.fill('rejected-fixture-key');
    await expect(testKey).toHaveText('Test and save key');
    await testKey.click();
    await expect(settings.getByRole('alert')).toContainText('mistyped');
    await expect(page.getByTestId('setup-frame')).toBeVisible();

    const model = settings.getByTestId('model-select');
    await model.selectOption('claude-haiku-5-5');
    await expect(testKey).toBeDisabled();
    await model.selectOption('gpt-6-luna');
    await input.fill(key);
    await expect(testKey).toHaveText('Test and save key');
    await testKey.click();
    await expect(page.getByTestId('setup-frame')).toHaveCount(0);
    await expect(page.getByTestId('tab-digest')).toHaveAttribute('aria-selected', 'true');

    await expect(page.getByTestId('overview')).toHaveText('The open reading panel picked up the saved key.');
    await expect(page).toHaveURL(`${FIXTURES}/article.html`);
  } finally {
    await context.close();
  }
});

test('short pages ask before digesting; restricted pages get a badge', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/short.html`);
  await toggle(sw, page);
  await expect(overlay(page)).toHaveAttribute('data-status', 'short');
  await expect(page.getByTestId('notice')).toContainText('already short');
  await expect(page.getByTestId('digest-anyway')).toBeVisible();
  expect(await apiCalls(sw)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(overlay(page)).toHaveCount(0);

  const chromePage = await context.newPage();
  await chromePage.goto('chrome://version');
  expect(await toggle(sw, chromePage)).toBe('restricted');
  expect(await activeBadge(sw)).toBe('!');
  await context.close();
});

const PRIVACY_POLICY_URL = 'https://arjuntheprogrammer.github.io/easy_digest/privacy.html';

test('settings autosave rapid edits and survive a reload', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  const extId = new URL(sw.url()).host;
  const optionsUrl = `chrome-extension://${extId}/options.html`;
  await page.goto(optionsUrl);
  const privacyLink = page.getByRole('link', { name: 'Privacy policy', exact: true });
  await expect(privacyLink).toHaveAttribute('href', PRIVACY_POLICY_URL);
  const select = page.getByTestId('model-select');
  await expect(select).toHaveValue('gpt-6-luna');
  const values = await select.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  expect(values).toEqual(['gpt-6-luna', 'claude-haiku-5-5']);
  const other = await context.newPage();
  await other.goto(optionsUrl);
  await other.getByText('Advanced settings', { exact: true }).click();
  await expect(other.getByTestId('effort-medium')).toBeVisible();
  const advanced = page.getByText('Advanced settings', { exact: true });
  await expect(page.getByRole('group', { name: 'Reasoning effort' })).toBeHidden();
  await expect(page.getByTestId('fast-first-view')).toBeHidden();
  await expect(page.getByTestId('priority')).toBeHidden();
  await expect(page.getByRole('group', { name: 'Theme' })).toBeHidden();
  await advanced.click();
  await expect(page.getByTestId('effort-medium')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('fast-first-view')).not.toBeChecked();
  await expect(page.getByTestId('priority')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Theme' })).toBeVisible();

  await page.getByTestId('effort-low').click();
  await page.getByTestId('fast-first-view').check();
  await page.getByTestId('priority').check();
  await select.selectOption('claude-haiku-5-5');
  await advanced.click();
  await expect(page.getByTestId('effort-low')).toBeHidden();
  await other.getByTestId('theme-dark').click();
  const saved = () => sw.evaluate(async () => (await chrome.storage.local.get('settings')).settings);
  await expect.poll(saved).toMatchObject({ effort: 'low', model: 'claude-haiku-5-5', fastFirstView: true, priority: true, theme: 'dark' });
  await other.close();

  await page.reload();
  await expect(select).toHaveValue('claude-haiku-5-5');
  await advanced.click();
  await expect(page.getByTestId('effort-low')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('fast-first-view')).toBeChecked();
  await expect(page.getByTestId('priority')).toBeChecked();
  await expect(page.getByTestId('theme-dark')).toHaveAttribute('aria-pressed', 'true');

  await select.selectOption('gpt-6-luna');
  await page.getByTestId('effort-medium').click();
  await expect.poll(saved).toMatchObject({ effort: 'medium', model: 'gpt-6-luna' });

  await page.goto(`${optionsUrl}?welcome=1`);
  await expect(page.getByRole('heading', { name: 'Set up your model' })).toBeVisible();
  await expect(privacyLink).toHaveAttribute('href', PRIVACY_POLICY_URL);
  await context.route(PRIVACY_POLICY_URL, (route) => route.fulfill({ body: 'EasyDigest Privacy Policy' }));
  const [policyTab] = await Promise.all([context.waitForEvent('page'), privacyLink.click()]);
  await expect(policyTab).toHaveURL(PRIVACY_POLICY_URL);
  await expect(page).toHaveURL(`${optionsUrl}?welcome=1`);
  await policyTab.close();

  await page.goto(`${optionsUrl}?welcome=research`);
  await expect(page.getByRole('heading', { name: 'EasyDigest account' })).toBeVisible();
  await expect(privacyLink).toHaveAttribute('href', PRIVACY_POLICY_URL);
  await context.close();
});

test('one Settings tab contains account and model controls and returns to Digest', async () => {
  const { context, sw } = await launch();
  try {
    await sw.evaluate(() => chrome.storage.local.set({ panelWidth: 360 }));
    const page = await context.newPage();
    await page.goto(`${FIXTURES}/short.html`);
    await toggle(sw, page);
    const tablist = page.getByRole('tablist', { name: 'View' });
    for (const label of ['Digest', 'Ask', 'Debate', 'Settings', 'Feedback']) {
      const item = tablist.getByRole('tab', { name: label, exact: true });
      await expect(item).toBeVisible();
      await expect(item.locator('svg[aria-hidden="true"]')).toBeVisible();
    }
    const openPanel = await sw.evaluate(async () => {
      const tabs = await chrome.tabs.query({});
      Object.assign(globalThis, { nativePanelOpened: false });
      chrome.sidePanel.open = async () => { Object.assign(globalThis, { nativePanelOpened: true }); };
      return tabs.length;
    });
    const tab = page.getByRole('tab', { name: 'Settings' });
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
    const settings = page.frameLocator('[data-testid="setup-frame"]');
    await expect(settings.getByRole('heading', { name: 'EasyDigest account' })).toBeVisible();
    await expect(settings.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', PRIVACY_POLICY_URL);
    await expect(settings.getByTestId('fast-first-view')).toBeHidden();
    await settings.getByText('Advanced settings', { exact: true }).click();
    await expect(settings.getByTestId('fast-first-view')).toHaveCount(1);
    await expect(settings.getByTestId('priority')).toHaveCount(1);
    await expect(page.getByTestId('fast-first-view')).toHaveCount(0);
    await expect(settings.getByRole('button', { name: /^Save/ })).toHaveCount(0);
    await page.getByRole('button', { name: 'Return to Digest', exact: true }).click();
    await expect(tab).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByTestId('tab-digest')).toHaveAttribute('aria-selected', 'true');
    expect(await sw.evaluate(async () => ({
      tabCount: (await chrome.tabs.query({})).length,
      nativePanelOpened: (globalThis as any).nativePanelOpened,
    }))).toEqual({ tabCount: openPanel, nativePanelOpened: false });
    await expect(page).toHaveURL(`${FIXTURES}/short.html`);
  } finally {
    await context.close();
  }
});

test('bulk Settings deletes require confirmation and preserve data when dismissed', async () => {
  const { context, sw } = await launch();
  try {
    const options = await context.newPage();
    await options.goto(new URL('options.html', sw.url()).href);
    const accountStatus = async () => {
      const result = await options.evaluate<ResponseMap['accountStatus']>(() => chrome.runtime.sendMessage({ type: 'accountStatus' }));
      if (!result.ok) throw new Error('Could not read the fixture account status.');
      return result.data;
    };
    let account = await accountStatus();
    if (account.configured) {
      await options.getByRole('button', { name: 'New account' }).click();
      await options.getByLabel('Email', { exact: true }).fill(`bulk-delete-${crypto.randomUUID()}@example.test`);
      await options.getByLabel('Password', { exact: true }).fill('A-local-emulator-password-2026');
      await options.getByRole('button', { name: 'Create account' }).click();
      await expect(options.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible();
      account = await accountStatus();
      expect(account.user).not.toBeNull();
    }
    await options.close();

    const accountId = account.user ? encodeURIComponent(account.user.id) : '';
    const prefix = accountId ? `account:${accountId}:` : '';
    const retained = {
      [accountId ? `debateLibrary:${accountId}` : 'debateLibrary']: { fixture: 'saved debate' },
    };
    const cached = {
      cacheIndex: {
        'cache:01234567': { kind: 'digest', usedAt: 1 },
        'cache:89abcdef': { kind: 'topic', usedAt: 2 },
      },
      'cache:01234567': { fixture: 'cached Digest' },
      'cache:89abcdef': { fixture: 'cached debate suggestions' },
    };
    const entries = {
      [`${prefix}chatIndex`]: [{ id: 'bulk-fixture', kind: 'ask' }],
      [`${prefix}chat:bulk-fixture`]: { fixture: 'saved chat' },
      ...cached,
      ...retained,
    };
    await sw.evaluate((items) => chrome.storage.local.set(items), entries);
    const stored = () => sw.evaluate((keys) => chrome.storage.local.get(keys), Object.keys(entries));
    const page = await context.newPage();
    const focusWarnings: string[] = [];
    page.on('console', (message) => {
      if (/blocked autofocusing/i.test(message.text())) focusWarnings.push(message.text());
    });
    await page.goto(`${FIXTURES}/short.html`);
    await toggle(sw, page);
    await page.getByTestId('settings-btn').click();
    const settings = page.frameLocator('[data-testid="setup-frame"]');
    const deleteChats = settings.getByTestId('clear-chats');
    const clearCache = settings.getByTestId('clear-cache');
    const chatsDialog = settings.getByRole('alertdialog', { name: 'Delete past chats?' });
    const cacheDialog = settings.getByRole('alertdialog', { name: 'Clear cached Digests?' });

    await deleteChats.click();
    await expect(chatsDialog).toBeVisible();
    const cancelChats = chatsDialog.getByRole('button', { name: 'Cancel', exact: true });
    await expect(cancelChats).toBeFocused();
    expect(await stored()).toEqual(entries);
    await cancelChats.click();
    await expect(chatsDialog).toBeHidden();
    expect(await stored()).toEqual(entries);

    await clearCache.click();
    await expect(cacheDialog).toBeVisible();
    const cancelCache = cacheDialog.getByRole('button', { name: 'Cancel', exact: true });
    await expect(cancelCache).toBeFocused();
    await cancelCache.click();
    await expect(cacheDialog).toBeHidden();
    expect(await stored()).toEqual(entries);
    await clearCache.click();
    await cacheDialog.getByRole('button', { name: 'Cancel', exact: true }).press('Escape');
    await expect(cacheDialog).toBeHidden();
    await expect(clearCache).toBeVisible();
    expect(await stored()).toEqual(entries);

    await deleteChats.click();
    await chatsDialog.getByRole('button', { name: 'Delete chats', exact: true }).click();
    await expect(settings.getByText(/Deleted 1 past chat/)).toBeVisible();
    await expect.poll(stored).toEqual({ ...cached, ...retained });
    await clearCache.click();
    await cacheDialog.getByRole('button', { name: 'Clear cache', exact: true }).click();
    await expect(settings.getByText('Cleared 2 cached items', { exact: true })).toBeVisible();
    await expect.poll(stored).toEqual(retained);
    expect(focusWarnings).toEqual([]);
    expect(await apiCalls(sw)).toBe(0);
  } finally {
    await context.close();
  }
});
