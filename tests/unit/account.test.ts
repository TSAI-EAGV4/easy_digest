import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleAccount } from '../../src/background/account';

const firebase = vi.hoisted(() => {
  const user = { uid: 'reader', email: 'reader@example.test', emailVerified: true };
  const auth = { currentUser: null as typeof user | null, authStateReady: async () => {} };
  return {
    auth,
    user,
    signIn: vi.fn(async () => { auth.currentUser = user; }),
    signInWithEmail: vi.fn(async () => { auth.currentUser = user; }),
  };
});

vi.mock('firebase/app', () => ({ initializeApp: () => ({}) }));
vi.mock('firebase/auth/web-extension', () => ({
  initializeAuth: () => firebase.auth,
  indexedDBLocalPersistence: {},
  GoogleAuthProvider: { credential: (_idToken: null, accessToken: string) => ({ accessToken }) },
  signInWithCredential: firebase.signIn,
  signInWithEmailAndPassword: firebase.signInWithEmail,
}));

const signedIn = {
  ok: true,
  data: {
    configured: true,
    googleAvailable: true,
    user: { id: firebase.user.uid, email: firebase.user.email, emailVerified: true },
  },
};

function mockChrome() {
  let activeTabId = 17;
  const query = vi.fn(async () => [{ id: activeTabId, windowId: 3 }]);
  const getAuthToken = vi.fn(async () => {
    // The Google sign-in dialog can change Chrome's active tab.
    activeTabId = 28;
    return { token: 'test-google-access-token' };
  });
  const updateTab = vi.fn(async (id: number) => ({ id, windowId: 5 }));
  const updateWindow = vi.fn(async () => {});

  vi.stubGlobal('chrome', {
    identity: { getAuthToken },
    tabs: { query, update: updateTab },
    windows: { update: updateWindow },
  });
  return { query, getAuthToken, updateTab, updateWindow };
}

beforeEach(() => {
  vi.clearAllMocks();
  firebase.auth.currentUser = null;
  vi.stubGlobal('__FIREBASE_WEB_CONFIG__', { apiKey: 'test-key', projectId: 'test-project' });
  vi.stubGlobal('__FIREBASE_AUTH_EMULATOR__', '');
  vi.stubGlobal('__GOOGLE_SIGN_IN_ENABLED__', true);
});

afterEach(() => vi.unstubAllGlobals());

describe('returning to the article after Google sign-in', () => {
  it('restores and focuses the tab that was active before prompting', async () => {
    const { query, getAuthToken, updateTab, updateWindow } = mockChrome();

    await expect(handleAccount({ type: 'accountGoogle' })).resolves.toEqual(signedIn);

    expect(query).toHaveBeenCalledOnce();
    expect(query).toHaveBeenCalledWith({ active: true, lastFocusedWindow: true });
    expect(getAuthToken).toHaveBeenCalledWith({ interactive: true });
    expect(firebase.signIn).toHaveBeenCalledWith(firebase.auth, { accessToken: 'test-google-access-token' });
    expect(updateTab).toHaveBeenCalledOnce();
    expect(updateTab).toHaveBeenCalledWith(17, { active: true });
    expect(updateTab).toHaveBeenCalledAfter(firebase.signIn);
    expect(updateWindow).toHaveBeenCalledWith(5, { focused: true });
  });

  it('uses the original article tab when an explicit source was supplied', async () => {
    const { query, updateTab, updateWindow } = mockChrome();

    await expect(handleAccount({ type: 'accountGoogle' }, 23)).resolves.toEqual(signedIn);

    expect(query).not.toHaveBeenCalled();
    expect(updateTab).toHaveBeenCalledWith(23, { active: true });
    expect(updateWindow).toHaveBeenCalledWith(5, { focused: true });
  });

  it('completes sign-in when the original tab has closed', async () => {
    const { updateTab, updateWindow } = mockChrome();
    updateTab.mockRejectedValueOnce(new Error('No tab with id: 23.'));

    await expect(handleAccount({ type: 'accountGoogle' }, 23)).resolves.toEqual(signedIn);

    expect(updateTab).toHaveBeenCalledWith(23, { active: true });
    expect(updateWindow).not.toHaveBeenCalled();
  });

  it('leaves the current tab and window alone for email sign-in', async () => {
    const { query, getAuthToken, updateTab, updateWindow } = mockChrome();

    await expect(handleAccount({
      type: 'accountEmail', mode: 'signIn', email: 'reader@example.test', password: 'test-password',
    }, 23)).resolves.toEqual(signedIn);

    expect(firebase.signInWithEmail).toHaveBeenCalledOnce();
    expect(query).not.toHaveBeenCalled();
    expect(getAuthToken).not.toHaveBeenCalled();
    expect(updateTab).not.toHaveBeenCalled();
    expect(updateWindow).not.toHaveBeenCalled();
  });
});
