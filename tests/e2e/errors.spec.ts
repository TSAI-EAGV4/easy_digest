// End-to-end: error states, short pages, restricted pages and settings.

import { expect, test } from '@playwright/test';
import { activeBadge, apiCalls, FIXTURES, launch, overlay, toggle } from './helpers';

test('invalid key shows "rejected" with a settings button, then recovers', async () => {
  const { context, sw } = await launch();
  const options = await context.newPage();
  await options.goto(`chrome-extension://${new URL(sw.url()).host}/options.html`);
  await options.getByTestId('key-input').fill('sk-invalid-easydigest-test-key');
  await options.getByRole('button', { name: 'Save key', exact: true }).click();
  await expect(options.getByText('OpenAI API key saved.')).toBeVisible();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.html`);
  await toggle(sw, page);
  const ov = overlay(page);
  await expect(ov).toHaveAttribute('data-status', 'error', { timeout: 60_000 });
  await expect(page.getByTestId('notice')).toContainText('rejected');
  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('settings')).toBeVisible();
  await expect(page.getByTestId('key-input')).toHaveCount(0);
  await options.getByTestId('remove-model-key').click();
  await expect(options.getByText('OpenAI API key removed.')).toBeVisible();
  await context.close();
});

test('an open Digest resumes when a key is saved in the side panel', async () => {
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

    const settings = await context.newPage();
    await settings.goto(new URL('side-panel.html', sw.url()).href);
    await settings.getByTestId('key-input').fill(key);
    await page.bringToFront();
    await settings.getByRole('button', { name: 'Save key', exact: true }).evaluate((button) => (button as HTMLButtonElement).click());
    await expect(settings.getByText('OpenAI API key saved.')).toBeVisible();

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

test('settings: the two models, effort and save', async () => {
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
  await expect(page.getByTestId('effort-medium')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('fast-first-view')).not.toBeChecked();

  await page.getByTestId('effort-low').click();
  await select.selectOption('claude-haiku-5-5');
  await page.getByTestId('save-settings').click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  const saved = await sw.evaluate(async () => (await chrome.storage.local.get('settings')).settings);
  expect(saved).toMatchObject({ effort: 'low', model: 'claude-haiku-5-5' });

  await select.selectOption('gpt-6-luna');
  await page.getByTestId('effort-medium').click();
  await page.getByTestId('save-settings').click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  const saved2 = await sw.evaluate(async () => (await chrome.storage.local.get('settings')).settings);
  expect(saved2).toMatchObject({ effort: 'medium', model: 'gpt-6-luna' });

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

test('settings: opens account and model settings beside the current page', async () => {
  const { context, sw } = await launch();
  try {
    const page = await context.newPage();
    await page.goto(`${FIXTURES}/short.html`);
    await toggle(sw, page);
    await page.getByTestId('settings-btn').click();
    await expect(page.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', PRIVACY_POLICY_URL);

    const { tabId, tabCount, panelPath } = await sw.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      const tabs = await chrome.tabs.query({});
      const panel = await chrome.sidePanel.getOptions({ tabId: tab.id });
      // Headless Chromium cannot show the browser's panel chrome. Record the API call.
      const panelCalls: chrome.sidePanel.OpenOptions[] = [];
      Object.assign(globalThis, { panelCalls });
      chrome.sidePanel.open = async (options) => { panelCalls.push(options); };
      return { tabId: tab.id, tabCount: tabs.length, panelPath: panel.path };
    });

    await page.getByTestId('open-extension-settings').click();
    await expect.poll(() => sw.evaluate(() => (globalThis as any).panelCalls)).toEqual([{ tabId }]);
    expect(panelPath).toBe('side-panel.html');
    expect(await sw.evaluate(async () => (await chrome.tabs.query({})).length)).toBe(tabCount);
    const [activeTabId] = await sw.evaluate(async () => {
      return (await chrome.tabs.query({ active: true, lastFocusedWindow: true })).map((tab) => tab.id);
    });
    expect(activeTabId).toBe(tabId);
    await expect(page.getByTestId('settings')).toBeVisible();
    await expect(page).toHaveURL(`${FIXTURES}/short.html`);
  } finally {
    await context.close();
  }
});
