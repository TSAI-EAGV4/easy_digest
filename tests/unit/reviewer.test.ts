import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openaiTurn } from '../../src/background/llm/openai';
import { reviewerAccess, reviewerConnection } from '../../src/background/reviewer';

const session = vi.hoisted(() => ({ id: 'reviewer-fixture' as string | null }));
vi.mock('../../src/background/account', () => ({
  sessionAccountId: async () => session.id,
  hostedTokenProvider: async () => session.id ? async () => 'fixture-firebase-token' : undefined,
}));

const URL = 'https://research.example/reviewer/model';

describe('reviewer model access', () => {
  const state: Record<string, unknown> = {};
  const hosted = vi.fn<typeof fetch>();

  beforeEach(() => {
    session.id = 'reviewer-fixture';
    for (const key of Object.keys(state)) delete state[key];
    hosted.mockReset();
    vi.stubGlobal('__HOSTED_MCP_URL__', 'https://research.example/mcp');
    vi.stubGlobal('fetch', hosted);
    vi.stubGlobal('chrome', {
      storage: { local: {
        get: async (key: string) => ({ [key]: state[key] }),
        set: async (values: object) => { Object.assign(state, values); },
      } },
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('requires server eligibility and explicit consent bound to the signed-in account', async () => {
    hosted.mockImplementation(async () => Response.json({ enabled: true, remaining: 7 }));
    expect(await reviewerConnection()).toBeUndefined();
    expect(await reviewerAccess()).toEqual({ ok: true, data: { enabled: true, active: false, remaining: 7 } });
    expect(await reviewerConnection()).toBeUndefined();
    expect(await reviewerAccess(true)).toEqual({ ok: true, data: { enabled: true, active: true, remaining: 7 } });
    expect(await reviewerConnection()).toMatchObject({ url: URL });
    expect(hosted.mock.calls[0]).toEqual([URL, expect.objectContaining({
      headers: { authorization: 'Bearer fixture-firebase-token' },
    })]);
    session.id = 'a-different-account';
    expect(await reviewerConnection()).toBeUndefined();
    session.id = null;
    expect(await reviewerConnection()).toBeUndefined();
  });

  it('does not start access when the server denies the account or its allowance is exhausted', async () => {
    hosted.mockResolvedValueOnce(new Response(null, { status: 403 }));
    expect(await reviewerAccess(true)).toEqual({ ok: true, data: { enabled: false, active: false, remaining: 0 } });
    hosted.mockResolvedValueOnce(Response.json({ enabled: true, remaining: 0 }));
    expect(await reviewerAccess(true)).toEqual({ ok: true, data: { enabled: true, active: false, remaining: 0 } });
    expect(await reviewerConnection()).toBeUndefined();
  });

  it('uses a Firebase token and full replay for reviewer requests while preserving direct provider calls', async () => {
    hosted.mockImplementation(async () => new Response(null, { status: 429 }));
    const request = {
      apiKey: '',
      model: 'gpt-6-luna',
      system: 'fixture instructions',
      messages: [
        { role: 'assistant' as const, text: 'Earlier answer', calls: [], native: { provider: 'openai' as const, id: 'resp_previous', items: [] } },
        { role: 'user' as const, content: 'Follow-up' },
      ],
      opt: { effort: 'medium' as const, verbosity: null, priority: true },
      keep: 'continue' as const,
      signal: new AbortController().signal,
    };

    await openaiTurn({ ...request, reviewer: { url: URL, token: async () => 'fixture-firebase-token' } });
    const [hostedUrl, hostedInit] = hosted.mock.calls[0];
    expect(hostedUrl).toBe(URL);
    expect(hostedInit?.headers).toMatchObject({ authorization: 'Bearer fixture-firebase-token' });
    const hostedBody = JSON.parse(String(hostedInit?.body));
    expect(hostedBody).toMatchObject({ store: false, stream: true });
    expect(hostedBody).not.toHaveProperty('service_tier');
    expect(hostedBody).not.toHaveProperty('previous_response_id');

    await openaiTurn({ ...request, apiKey: 'fixture-user-key' });
    const [directUrl, directInit] = hosted.mock.calls[1];
    expect(directUrl).toBe('https://api.openai.com/v1/responses');
    expect(directInit?.headers).toMatchObject({ authorization: 'Bearer fixture-user-key' });
    expect(JSON.parse(String(directInit?.body))).toMatchObject({
      store: true, service_tier: 'priority', previous_response_id: 'resp_previous',
    });
  });
});
