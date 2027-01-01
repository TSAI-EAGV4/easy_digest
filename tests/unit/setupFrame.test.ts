import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { claimSetupFrame, forgetSetupFrame, grantSetupFrame, isAuthorizedSetupFrame } from '../../src/background/setupFrame';

const extensionId = 'easydigest';
const reader = { id: extensionId, url: 'https://example.test/article', tab: { id: 5 }, frameId: 0, documentId: 'reader' } as chrome.runtime.MessageSender;
const setup: chrome.runtime.MessageSender = { ...reader, url: `chrome-extension://${extensionId}/setup.html`, frameId: 3, documentId: 'setup', documentLifecycle: 'active' };

const stored = new Map<string, unknown>();
const sendMessage = vi.fn();

beforeEach(() => {
  stored.clear();
  sendMessage.mockReset().mockResolvedValue({ ok: true });
  vi.stubGlobal('chrome', {
    runtime: { id: extensionId, getURL: (path: string) => `chrome-extension://${extensionId}/${path}` },
    tabs: { sendMessage },
    storage: { session: {
      get: async (key: string) => ({ [key]: stored.get(key) }),
      set: async (items: Record<string, unknown>) => { for (const [key, value] of Object.entries(items)) stored.set(key, value); },
      remove: async (key: string) => { stored.delete(key); },
    } },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('embedded setup access', () => {
  it('authorizes only the claimed child document, consuming the grant once', async () => {
    const grant = (await grantSetupFrame(reader))!;
    const otherFrame = { ...setup, frameId: 4, documentId: 'other' };
    expect(await isAuthorizedSetupFrame(setup)).toBe(false);
    expect(await Promise.all([claimSetupFrame(grant, setup), claimSetupFrame(grant, otherFrame)])).toEqual([true, false]);
    expect(sendMessage).toHaveBeenCalledWith(5, { type: 'ping' }, { documentId: 'reader' });
    expect(await isAuthorizedSetupFrame(setup)).toBe(true);
    expect(await isAuthorizedSetupFrame(otherFrame)).toBe(false);
    expect(await isAuthorizedSetupFrame({ ...setup, documentId: 'replacement' })).toBe(false);
    expect(await isAuthorizedSetupFrame({ ...setup, documentLifecycle: 'cached' })).toBe(false);
    await forgetSetupFrame(5);
    expect(await isAuthorizedSetupFrame(setup)).toBe(false);
  });

  it('rejects the wrong tab, extension page, frame or an absent reader', async () => {
    expect(await grantSetupFrame(setup)).toBeNull();
    expect(await grantSetupFrame({ ...reader, id: 'other' })).toBeNull();
    const grant = (await grantSetupFrame(reader))!;
    expect(await claimSetupFrame(grant, { ...setup, tab: { ...setup.tab!, id: 6 } })).toBe(false);
    expect(await claimSetupFrame(grant, { ...setup, url: `chrome-extension://${extensionId}/debate.html` })).toBe(false);
    expect(await claimSetupFrame(grant, { ...setup, frameId: 0 })).toBe(false);
    expect(await claimSetupFrame(grant, { ...setup, documentId: undefined })).toBe(false);
    sendMessage.mockRejectedValueOnce(new Error('Document is gone'));
    expect(await claimSetupFrame(grant, setup)).toBe(false);
  });

  it('expires both unclaimed grants and claimed document access', async () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(0);
    const oldGrant = (await grantSetupFrame(reader))!;
    clock.mockReturnValue(90_000);
    expect(await claimSetupFrame(oldGrant, setup)).toBe(false);
    const newGrant = (await grantSetupFrame(reader))!;
    expect(await claimSetupFrame(newGrant, setup)).toBe(true);
    clock.mockReturnValue(90_000 + 30 * 60_000);
    expect(await isAuthorizedSetupFrame(setup)).toBe(false);
  });
});
