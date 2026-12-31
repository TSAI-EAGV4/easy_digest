import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEBATE_COMPARISON_SCHEMA, localDebateLibrary } from '../../src/background/debateLibrary';
import type { ToolOutput } from '../../src/background/tools';

const article = 'https://article.example/pensions';
const reference = 'https://reference.example/report';
const quote = 'The independent committee published a long review of the plan.';

function draft(question = 'Should pensions be increased?', page_url = article) {
  return {
    question,
    page_title: 'The pension proposal',
    page_url,
    page_side: 'yes',
    page_position: 'The proposal addresses pension costs.',
    arguments: ['Retirees need financial stability.'],
    sources: [{
      name: 'Committee', title: 'Independent review', url: reference, side: 'no',
      position: 'The proposal requires changes.',
      replies: [{ argument: 1, stance: 'disagrees', reason: 'The evidence was inconclusive.', quote }],
    }],
    common_ground: 'Retirees need financial stability.',
    still_disputed: 'They differ on costs.',
    left_out: 'Neither side covered disability pensions.',
  };
}

describe('local Debate library', () => {
  let stored: Record<string, unknown>;
  const get = vi.fn(async () => structuredClone(stored));
  const set = vi.fn(async (patch: Record<string, unknown>) => { stored = { ...stored, ...structuredClone(patch) }; });
  const readSource = vi.fn(async (_url: string): Promise<ToolOutput> => ({ ok: true, data: { text: quote } }));

  beforeEach(() => {
    stored = {};
    vi.clearAllMocks();
    vi.stubGlobal('chrome', { storage: { local: { get, set } } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('checks quotes, saves locally, and reloads the same profile library', async () => {
    const writer = localDebateLibrary(readSource);
    expect(await writer.save(draft())).toMatchObject({ ok: true, data: { id: 'D-1', question: draft().question } });
    expect(readSource.mock.calls).toEqual([[reference]]);

    const reopened = localDebateLibrary();
    expect(await reopened.list())
      .toMatchObject({ ok: true, data: [{ id: 'D-1', sources: [{ url: reference }] }] });
    expect(await reopened.get('D-1')).toMatchObject({
      ok: true, data: { arguments: [{ number: 1, text: draft().arguments[0] }], sources: [{ replies: [{ quote }] }] },
    });
  });

  it('reads previously stored account libraries and exposes only comparison fields in the model schema', async () => {
    stored['debateLibrary:uid%2Flegacy'] = {
      next_id: 3,
      debates: [{ ...draft(), id: 'D-2', created: '2026-06-01T10:30:00.000Z', updated: '2026-06-04T10:30:00.000Z' }],
    };
    const library = localDebateLibrary(undefined, 'uid/legacy');
    expect(await library.list()).toMatchObject({ ok: true, data: [{ id: 'D-2', updated: '2026-06-04T10:30:00.000Z' }] });
    expect(await library.get('D-2')).toMatchObject({ ok: true, data: { arguments: [{ number: 1, text: draft().arguments[0] }] } });
    expect(DEBATE_COMPARISON_SCHEMA.required).toEqual([
      'page_side', 'page_position', 'arguments', 'sources', 'common_ground', 'still_disputed', 'left_out',
    ]);
    expect(set).not.toHaveBeenCalled();
  });

  it('checks source references and actual quotations before saving', async () => {
    const writer = localDebateLibrary(readSource);
    const invalid = draft();
    invalid.sources[0].replies[0].argument = 2;
    expect(await writer.save(invalid)).toMatchObject({ ok: false, error: { message: expect.stringContaining('distinct arguments') } });
    expect(readSource).not.toHaveBeenCalled();

    invalid.sources[0].replies[0] = { ...invalid.sources[0].replies[0], argument: 1, quote: 'This invented quotation must never be saved.' };
    expect(await writer.save(invalid)).toMatchObject({ ok: false, error: { message: expect.stringContaining('Quotes could not be confirmed') } });
    expect(set).not.toHaveBeenCalled();

    const correct = draft();
    correct.sources[0].replies[0].quote = 'THE independent committee … review of the plan';
    expect(await writer.save(correct)).toMatchObject({ ok: true });
  });

  it('stops before writing when cancelled during quote validation', async () => {
    const controller = new AbortController();
    readSource.mockImplementationOnce(async () => {
      controller.abort();
      return { ok: true, data: { text: quote } };
    });
    const writer = localDebateLibrary(readSource);
    expect(await writer.save(draft(), controller.signal))
      .toMatchObject({ ok: false, error: { message: 'The debate was stopped before saving.' } });
    expect(set).not.toHaveBeenCalled();
  });

  it('serializes saves across tabs and returns existing matches for normalized pages and questions', async () => {
    const a = localDebateLibrary(readSource);
    const b = localDebateLibrary(readSource);
    const saved = await Promise.all([
      a.save(draft()),
      b.save(draft('SHOULD pensions BE increased!', article + '/?utm_source=mail#later')),
    ]);
    expect(saved[0]).toMatchObject({ ok: true, data: { id: 'D-1' } });
    expect(saved[1]).toEqual(saved[0]);
    expect(set).toHaveBeenCalledTimes(1);
    readSource.mockClear();
    expect(await b.save(draft())).toEqual(saved[0]);
    expect(readSource).not.toHaveBeenCalled();
  });

  it('deletes a valid ID idempotently and never reuses it', async () => {
    const library = localDebateLibrary(readSource);
    expect(await library.save(draft())).toMatchObject({ ok: true, data: { id: 'D-1' } });
    expect(await library.remove('D-1')).toEqual({ ok: true, data: { id: 'D-1' } });
    set.mockClear();
    expect(await library.remove('D-1')).toEqual({ ok: true, data: { id: 'D-1' } });
    expect(await library.remove('invalid')).toMatchObject({ ok: false });
    expect(await library.get('D-1')).toMatchObject({ ok: false });
    expect(set).not.toHaveBeenCalled();
    expect(await library.save(draft())).toMatchObject({ ok: true, data: { id: 'D-2' } });
  });

  it('protects existing data when web research is unavailable or local storage is damaged', async () => {
    const offline = localDebateLibrary();
    expect(await offline.save(draft())).toMatchObject({ ok: false, error: { message: expect.stringContaining('Sign in') } });
    stored.debateLibrary = { next_id: 1, debates: [{ id: 'invalid' }] };
    expect(await offline.list()).toMatchObject({ ok: false, error: { message: expect.stringContaining('damaged') } });
    expect(set).not.toHaveBeenCalled();
  });

  it('keeps each signed-in account and local developer data separate in Chrome', async () => {
    const alice = localDebateLibrary(readSource, 'uid-one');
    const bob = localDebateLibrary(readSource, 'uid-two');
    const dev = localDebateLibrary();
    expect(await alice.save(draft())).toMatchObject({ ok: true, data: { id: 'D-1' } });
    expect(await bob.get('D-1')).toMatchObject({ ok: false });
    expect(await bob.save(draft('Should pensions be cut?'))).toMatchObject({ ok: true, data: { id: 'D-1' } });
    expect(await dev.list()).toEqual({ ok: true, data: [] });
    expect(await alice.get('D-1')).toMatchObject({ ok: true, data: { question: draft().question } });
  });
});
