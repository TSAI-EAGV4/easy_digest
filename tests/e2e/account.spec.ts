import { expect, test } from '@playwright/test';
import { FIXTURES, launch, overlay, toggle } from './helpers';

test.skip(!process.env.EASYDIGEST_AUTH_EMULATOR_URL, 'Requires the Firebase Auth emulator and an emulator build.');

test('Digest works after model setup and Ask and Debate unlock after sign-in', async () => {
  const { context, sw } = await launch();
  try {
    const findWelcome = () => context.pages().find((p) => p.url().includes('/options.html?welcome'));
    await expect.poll(() => !!findWelcome()).toBe(true);
    const welcome = findWelcome()!;
    await expect(welcome.getByRole('heading', { name: 'Set up your model' })).toBeVisible();
    await expect(welcome.getByTestId('model-select')).toHaveValue('gpt-6-luna');
    await expect(welcome.getByTestId('save-settings')).toBeDisabled();
    await welcome.getByTestId('key-input').fill('only-a-local-test-value');
    await welcome.getByTestId('save-settings').click();
    await expect(welcome.getByRole('heading', { name: 'EasyDigest account' })).toBeVisible();
    await welcome.getByRole('button', { name: 'Continue without signing in' }).click();
    await expect(welcome.getByTestId('effort-medium')).toHaveAttribute('aria-pressed', 'true');
    await expect(welcome.getByTestId('remove-model-key')).toBeVisible();
    await welcome.close();

    const page = await context.newPage();
    await page.goto(`${FIXTURES}/short.html`);
    expect(await toggle(sw, page)).toBe('sent');
    await expect(overlay(page)).toHaveAttribute('data-status', 'short');
    for (const tab of ['ask', 'debate']) {
      await page.getByTestId(`tab-${tab}`).click();
      await expect(page.getByText('Sign in to use Ask and Debate')).toBeVisible();
      await expect(page.getByTestId('ask-input')).toHaveCount(0);
    }

    const options = await context.newPage();
    await options.goto(`chrome-extension://${new URL(sw.url()).host}/options.html`);
    const access = await options.evaluate(() => chrome.runtime.sendMessage({ type: 'accountFeatures' }));
    expect(access).toEqual({ allowed: false });
    await options.getByRole('button', { name: 'New account' }).click();
    await options.getByLabel('Email', { exact: true }).fill(`welcome-${crypto.randomUUID()}@example.test`);
    await options.getByLabel('Password', { exact: true }).fill('A-local-emulator-password-2026');
    await options.getByRole('button', { name: 'Create account' }).click();
    await expect(options.getByRole('button', { name: 'Sign out' })).toBeVisible();
    await page.bringToFront();
    await page.getByTestId('tab-digest').click();
    await page.getByTestId('tab-ask').click();
    const ask = page.getByTestId('ask');
    await expect(ask.getByTestId('ask-effort-label')).toHaveText('Medium');
    await sw.evaluate(() => {
      const original = globalThis.fetch.bind(globalThis);
      globalThis.fetch = async (input, init) => {
        if (String(input) !== 'https://api.openai.com/v1/responses') return original(input, init);
        if (new Headers(init?.headers).get('authorization') !== 'Bearer only-a-local-test-value') {
          return new Response(null, { status: 401 });
        }
        const answer = {
          title: 'Answer from the page',
          sections: [{ heading: 'Summary', body: 'The test page is short.' }],
          sources: [],
          from_page: true,
          follow_ups: ['What is the main idea?', 'How does it conclude?', 'Can you explain the example?'],
        };
        const event = {
          type: 'response.completed',
          response: {
            output: [{ type: 'function_call', call_id: 'fixture-answer', name: 'give_answer', arguments: JSON.stringify(answer) }],
            usage: { input_tokens: 10, output_tokens: 5 },
          },
        };
        return new Response(`data: ${JSON.stringify(event)}\n\n`);
      };
    });
    await ask.getByTestId('ask-input').fill('What does the page say?');
    await ask.getByTestId('ask-send').click();
    await expect(ask.getByTestId('ask-answer')).toContainText('Answer from the page');
    await page.getByTestId('tab-debate').click();
    await expect(page.getByTestId('tab-debate')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('debate')).toBeVisible();

    const askHistory = () => options.evaluate(() => chrome.runtime.sendMessage({ type: 'listChats', kind: 'ask' }));
    await expect.poll(async () => (await askHistory()).length).toBe(1);
    await options.getByRole('button', { name: 'Sign out' }).click();
    await expect(options.getByRole('button', { name: 'Sign in with email' })).toBeVisible();
    await expect(overlay(page)).toHaveCount(0);
    expect(await toggle(sw, page)).toBe('sent');
    await expect(overlay(page)).toHaveAttribute('data-status', 'short');

    const secondEmail = `second-${crypto.randomUUID()}@example.test`;
    await options.getByRole('button', { name: 'New account' }).click();
    await options.getByLabel('Email', { exact: true }).fill(secondEmail);
    await options.getByLabel('Password', { exact: true }).fill('A-local-emulator-password-2026');
    await options.getByRole('button', { name: 'Create account' }).click();
    await expect(options.getByText(secondEmail, { exact: true })).toBeVisible();
    expect(await askHistory()).toEqual([]);
  } finally {
    await context.close();
  }
});

test('email registration, sign-out and sign-in use Firebase Auth', async () => {
  const { context, sw } = await launch();
  try {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${new URL(sw.url()).host}/options.html`);
    const email = `browser-${crypto.randomUUID()}@example.test`;
    const password = 'A-local-emulator-password-2026';
    await page.getByRole('button', { name: 'New account' }).click();
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText(email, { exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByText(email, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in with email' }).click();
    await expect(page.getByText(email, { exact: true })).toBeVisible();
  } finally {
    await context.close();
  }
});
