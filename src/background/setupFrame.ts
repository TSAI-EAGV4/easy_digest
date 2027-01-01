import type { ContentMessage } from '../shared/messages';

type SetupAccess =
  | { grant: string; readerDocumentId?: string; expiresAt: number }
  | { frameId: number; documentId: string; expiresAt: number };

const GRANT_LIFETIME_MS = 90_000;
const ACCESS_LIFETIME_MS = 30 * 60_000;
const pending = new Map<number, Promise<void>>();
const keyForTab = (tabId: number) => `setupFrame:${tabId}`;

/** Storage survives worker suspension. Serialize grants and claims for each tab. */
function updateAccess<T>(tabId: number, update: () => Promise<T>): Promise<T> {
  const result = (pending.get(tabId) ?? Promise.resolve()).then(update);
  const settled = result.then(() => {}, () => {});
  pending.set(tabId, settled);
  return result.finally(() => {
    if (pending.get(tabId) === settled) pending.delete(tabId);
  });
}

async function readAccess(tabId: number): Promise<SetupAccess | undefined> {
  const key = keyForTab(tabId);
  return (await chrome.storage.session.get(key))[key] as SetupAccess | undefined;
}

function setupDocument(sender: chrome.runtime.MessageSender) {
  const { tab, frameId, documentId } = sender;
  if (sender.id !== chrome.runtime.id || tab?.id == null || frameId == null || frameId <= 0 || !documentId) return;
  if (sender.url?.split(/[?#]/, 1)[0] !== chrome.runtime.getURL('setup.html')) return;
  if (sender.documentLifecycle && sender.documentLifecycle !== 'active') return;
  return { tabId: tab.id, frameId, documentId };
}

export async function grantSetupFrame(sender: chrome.runtime.MessageSender): Promise<string | null> {
  const tabId = sender.tab?.id;
  if (sender.id !== chrome.runtime.id || sender.frameId !== 0 || tabId == null || !/^(https?|file):/.test(sender.url ?? '')) return null;
  return updateAccess(tabId, async () => {
    const grant = crypto.randomUUID();
    const access: SetupAccess = { grant, readerDocumentId: sender.documentId, expiresAt: Date.now() + GRANT_LIFETIME_MS };
    await chrome.storage.session.set({ [keyForTab(tabId)]: access });
    return grant;
  });
}

export async function claimSetupFrame(grant: string, sender: chrome.runtime.MessageSender): Promise<boolean> {
  const setup = setupDocument(sender);
  if (!setup || typeof grant !== 'string' || !grant) return false;
  const { tabId, frameId, documentId } = setup;
  return updateAccess(tabId, async () => {
    const access = await readAccess(tabId);
    if (!access || !('grant' in access) || access.grant !== grant || access.expiresAt <= Date.now()) return false;
    if (access.readerDocumentId) {
      const reader = await chrome.tabs.sendMessage<ContentMessage, { ok?: boolean }>(
        tabId, { type: 'ping' }, { documentId: access.readerDocumentId },
      ).catch(() => undefined);
      if (!reader?.ok) return false;
    }
    const claimed: SetupAccess = { frameId, documentId, expiresAt: Date.now() + ACCESS_LIFETIME_MS };
    await chrome.storage.session.set({ [keyForTab(tabId)]: claimed });
    return true;
  });
}

export async function isAuthorizedSetupFrame(sender: chrome.runtime.MessageSender): Promise<boolean> {
  const setup = setupDocument(sender);
  if (!setup) return false;
  const access = await readAccess(setup.tabId);
  return !!access && 'documentId' in access && access.frameId === setup.frameId
    && access.documentId === setup.documentId && access.expiresAt > Date.now();
}

export function forgetSetupFrame(tabId: number): Promise<void> {
  return updateAccess(tabId, () => chrome.storage.session.remove(keyForTab(tabId)));
}
