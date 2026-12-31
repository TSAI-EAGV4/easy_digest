import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { importDebateLibrary, localDebateLibrary } from '../../src/background/debateLibrary';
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

  it('previews then saves locally and reloads the same profile library', async () => {
    const writer = localDebateLibrary('full', readSource);
    expect(await writer.preview('save_debate', draft())).toEqual({ ok: true, data: { before: null } });
    expect(set).not.toHaveBeenCalled();
    expect(await writer.call('save_debate', draft())).toMatchObject({ ok: true, data: { saved: { id: 'D-1', question: draft().question } } });
    expect(readSource.mock.calls).toEqual([[reference], [reference]]);

    const reopened = localDebateLibrary('read');
    expect(await reopened.call('list_debates', { query: 'pensions retirees', page_url: article + '/#later' }))
      .toMatchObject({ ok: true, data: { total: 1, debates: [{ id: 'D-1', sources: [{ url: reference }] }] } });
    expect(await reopened.call('get_debate', { debate_id: 'D-1' })).toMatchObject({
      ok: true, data: { arguments: [{ number: 1, text: draft().arguments[0] }], sources: [{ replies: [{ quote }] }] },
    });
    expect(await reopened.call('show_debate', { debate_id: 'D-1' }))
      .toEqual({ ok: true, data: { shown_to_user: true, showing: 'D-1' } });
    expect(await reopened.call('delete_debate', { debate_id: 'D-1' })).toMatchObject({ ok: false });
  });

  it('checks source references and actual quotations before saving', async () => {
    const writer = localDebateLibrary('full', readSource);
    const invalid = draft();
    invalid.sources[0].replies[0].argument = 2;
    expect(await writer.preview('save_debate', invalid)).toMatchObject({ ok: false, error: expect.stringContaining('distinct arguments') });
    expect(readSource).not.toHaveBeenCalled();

    invalid.sources[0].replies[0] = { ...invalid.sources[0].replies[0], argument: 1, quote: 'This invented quotation must never be saved.' };
    expect(await writer.call('save_debate', invalid)).toMatchObject({ ok: false, error: expect.stringContaining('Quotes could not be confirmed') });
    expect(set).not.toHaveBeenCalled();

    const correct = draft();
    correct.sources[0].replies[0].quote = 'THE independent committee … review of the plan';
    expect(await writer.call('save_debate', correct)).toMatchObject({ ok: true });
  });

  it('serializes writes, blocks duplicates across tabs, and rejects stale approvals', async () => {
    const a = localDebateLibrary('full', readSource);
    const b = localDebateLibrary('full', readSource);
    const saved = await Promise.all([
      a.call('save_debate', draft()),
      b.call('save_debate', draft('SHOULD pensions BE increased!', article + '/#later')),
    ]);
    expect(saved.filter(({ ok }) => ok)).toHaveLength(1);
    expect(saved.find(({ ok }) => !ok)).toMatchObject({ error: expect.stringContaining('already has a debate') });

    const remove = { debate_id: 'D-1' };
    expect(await a.preview('delete_debate', remove)).toMatchObject({ ok: true, data: { before: { id: 'D-1' } } });
    expect(await b.call('update_debate', { debate_id: 'D-1', common_ground: 'A local edit in another tab.' }))
      .toMatchObject({ ok: true, data: { updated: { id: 'D-1' } } });
    expect(await a.call('delete_debate', remove)).toMatchObject({ ok: false, error: expect.stringContaining('changed in another tab') });
    expect(await a.preview('delete_debate', remove)).toMatchObject({ ok: true });
    expect(await a.call('delete_debate', remove)).toMatchObject({ ok: true, data: { deleted: { id: 'D-1' } } });
    expect(await a.call('save_debate', draft())).toMatchObject({ ok: true, data: { saved: { id: 'D-2' } } });
  });

  it('protects existing data when web research is unavailable or local storage is damaged', async () => {
    const offline = localDebateLibrary('full');
    expect(await offline.call('save_debate', draft())).toMatchObject({ ok: false, error: expect.stringContaining('Sign in') });
    expect(localDebateLibrary('off').tools).toEqual([]);
    stored.debateLibrary = { next_id: 1, debates: [{ id: 'invalid' }] };
    expect(await offline.call('list_debates', {})).toMatchObject({ ok: false, error: expect.stringContaining('damaged') });
    expect(set).not.toHaveBeenCalled();
  });

  it('imports older local files atomically, retaining existing debates and skipping duplicates', async () => {
    const original = draft();
    const candidate = draft('Should pensions be reduced?');
    const { name: _, ...olderSource } = candidate.sources[0];
    const old = {
      next_id: 5,
      debates: [
        { ...original, id: 'D-3', created: '2026-01-01', updated: '2026-01-01' },
        { ...candidate, page_side: 'for', sources: [{ ...olderSource, side: 'against' }], id: 'D-4', created: '2026-01-01', updated: '2026-01-01' },
      ],
    };
    const writer = localDebateLibrary('full', readSource, 'group-a');
    expect(await writer.call('save_debate', original)).toMatchObject({ ok: true });
    readSource.mockClear();
    set.mockClear();
    expect(await importDebateLibrary(JSON.stringify(old), 'group-a')).toEqual({ ok: true, data: { imported: 1, skipped: 1 } });
    expect(readSource).not.toHaveBeenCalled();
    expect(set).toHaveBeenCalledTimes(1);
    expect(await writer.call('get_debate', { debate_id: 'D-2' })).toMatchObject({
      ok: true, data: { page_side: 'yes', sources: [{ name: 'reference.example', side: 'no' }] },
    });
    expect(await importDebateLibrary('{"debates":[{}]}', 'group-a')).toMatchObject({ ok: false });
    expect(set).toHaveBeenCalledTimes(1);
  });

  it('keeps each signed-in account and local developer data separate in Chrome', async () => {
    const alice = localDebateLibrary('full', readSource, 'uid-one');
    const bob = localDebateLibrary('full', readSource, 'uid-two');
    const dev = localDebateLibrary('read');
    expect(await alice.call('save_debate', draft())).toMatchObject({ ok: true, data: { saved: { id: 'D-1' } } });
    expect(await bob.call('get_debate', { debate_id: 'D-1' })).toMatchObject({ ok: false });
    expect(await bob.call('save_debate', draft('Should pensions be cut?'))).toMatchObject({ ok: true, data: { saved: { id: 'D-1' } } });
    expect(await dev.call('list_debates', {})).toEqual({ ok: true, data: { total: 0, debates: [] } });
    expect(await alice.call('get_debate', { debate_id: 'D-1' })).toMatchObject({ ok: true, data: { question: draft().question } });
  });
});
