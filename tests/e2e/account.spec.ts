import { expect, test } from '@playwright/test';
import { FIXTURES, launch, overlay, toggle } from './helpers';

test.skip(!process.env.EASYDIGEST_AUTH_EMULATOR_URL, 'Requires the Firebase Auth emulator and an emulator build.');

test('model setup and sign-in return to the requesting reader tab', async () => {
  const { context, sw } = await launch();
  try {
    await sw.evaluate(() => {
      const original = globalThis.fetch.bind(globalThis);
      globalThis.fetch = async (input, init) => {
        if (String(input) !== 'https://api.openai.com/v1/responses') return original(input, init);
        if (new Headers(init?.headers).get('authorization') !== 'Bearer only-a-local-test-value') {
          return new Response(null, { status: 401 });
        }
        const format = JSON.parse(String(init?.body)).text?.format;
        if (format?.name === 'easydigest_connection_check') {
          const event = {
            type: 'response.completed',
            response: { output: [{ type: 'message', content: [{ type: 'output_text', text: '{"ok":true}' }] }] },
          };
          return new Response(`data: ${JSON.stringify(event)}\n\n`);
        }
        if (format?.name === 'easydigest_core') {
          const digest = {
            title: 'Sourdough',
            overview: 'The overview returns to the original article.',
            conclusion: 'Give fermentation enough time.',
            points: Array.from({ length: format.schema.properties.points.minItems }, (_, i) => ({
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
        }
        if (format?.name) return new Response(null, { status: 400 });
        const answer = {
          title: 'Answer from the page',
          sections: [{ heading: 'Summary', body: 'The test page is about sourdough.' }],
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

    const page = await context.newPage();
    const articleUrl = `${FIXTURES}/article.html`;
    await page.goto(articleUrl);
    const tabCount = context.pages().length;
    expect(await toggle(sw, page)).toBe('sent');
    const setup = page.getByTestId('setup-frame').contentFrame();
    await expect(page.getByRole('tab', { name: 'Digest' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('setup-frame')).toHaveCount(0);
    await page.getByRole('button', { name: 'Set up EasyDigest' }).click();
    await expect(setup.getByRole('heading', { name: 'Set up your model' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Digest', selected: true })).toHaveCount(0);
    await expect(setup.getByTestId('model-select')).toHaveValue('gpt-6-luna');
    const save = setup.getByTestId('test-model-key');
    await expect(save).toBeDisabled();
    await setup.getByTestId('key-input').fill('only-a-local-test-value');
    await expect(save).toHaveText('Test and save key');
    await save.click();
    await expect(page.getByTestId('overview')).toHaveText('The overview returns to the original article.');
    await expect(page.getByTestId('setup-frame')).toHaveCount(0);
    await expect(page).toHaveURL(articleUrl);
    expect(context.pages()).toHaveLength(tabCount);
    expect(context.pages().some((p) => p.url().includes('/options.html?welcome'))).toBe(false);

    async function createAccountFor(tab: 'Ask' | 'Debate') {
      const button = page.getByTestId(`tab-${tab.toLowerCase()}`);
      await button.click();
      await expect(page.getByTestId('setup-frame')).toHaveCount(0);
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await expect(setup.getByRole('heading', { name: `Sign in to use ${tab}` })).toBeVisible();
      await expect(setup.getByTestId('key-input')).toHaveCount(0);
      await setup.getByRole('button', { name: 'New account' }).click();
      await setup.getByLabel('Email', { exact: true }).fill(`embedded-${crypto.randomUUID()}@example.test`);
      await setup.getByLabel('Password', { exact: true }).fill('A-local-emulator-password-2026');
      await setup.getByRole('button', { name: 'Create account' }).click();
      await expect(page.getByTestId('setup-frame')).toHaveCount(0);
      await expect(button).toHaveAttribute('aria-selected', 'true');
    }

    await createAccountFor('Ask');
    const ask = page.getByTestId('ask');
    await expect(ask.getByTestId('ask-effort-label')).toHaveText('Medium');
    await ask.getByTestId('ask-input').fill('What does the page say?');
    await ask.getByTestId('ask-send').click();
    await expect(ask.getByTestId('ask-answer')).toContainText('Answer from the page');

    await page.getByRole('tab', { name: 'Settings', exact: true }).click();
    await setup.getByText('Advanced settings', { exact: true }).click();
    await setup.getByTestId('effort-low').click();
    const savedEffort = () => sw.evaluate(async () => {
      const { settings } = await chrome.storage.local.get<{ settings?: { effort: string } }>('settings');
      return settings?.effort;
    });
    await expect.poll(savedEffort).toBe('low');
    await page.getByRole('button', { name: 'Return to Ask', exact: true }).click();
    await expect(ask.getByTestId('ask-answer')).toContainText('Answer from the page');

    await page.getByTestId('tab-debate').click();
    await expect(page.getByTestId('tab-debate')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('debate')).toBeVisible();
    expect(context.pages()).toHaveLength(tabCount);

    const options = await context.newPage();
    await options.goto(`chrome-extension://${new URL(sw.url()).host}/options.html`);
    const askHistory = () => options.evaluate(() => chrome.runtime.sendMessage({ type: 'listChats', kind: 'ask' }));
    await expect.poll(async () => (await askHistory()).length).toBe(1);
    await options.getByRole('button', { name: 'Sign out' }).click();
    await expect(options.getByRole('button', { name: 'Sign in with email' })).toBeVisible();
    await expect(overlay(page)).toHaveCount(0);
    await page.goto(`${FIXTURES}/short.html`);
    expect(await toggle(sw, page)).toBe('sent');
    await expect(overlay(page)).toHaveAttribute('data-status', 'short');

    await createAccountFor('Debate');
    await expect(page.getByTestId('debate')).toBeVisible();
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
