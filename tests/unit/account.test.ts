import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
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
  GoogleAuthProvider: { credential: (idToken: string | null, accessToken?: string) => idToken ? { idToken } : { accessToken } },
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

const callbackUrl = 'https://abcdefghijklmnopabcdefghijklmnop.chromiumapp.org/google';
const hostedMcpUrl = 'https://easydigest.example.test/mcp';
const googleClientId = 'test-web-client.apps.googleusercontent.com';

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
  const launchWebAuthFlow = vi.fn(async ({ url }: { url: string }): Promise<string | undefined> => {
    activeTabId = 28;
    const callback = new URL(callbackUrl);
    callback.searchParams.set('state', new URL(url).searchParams.get('state')!);
    callback.searchParams.set('code', 'google-code');
    return callback.href;
  });

  vi.stubGlobal('chrome', {
    identity: { getAuthToken, getRedirectURL: () => callbackUrl, launchWebAuthFlow },
    tabs: { query, update: updateTab },
    windows: { update: updateWindow },
  });
  return { query, getAuthToken, updateTab, updateWindow, launchWebAuthFlow };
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

describe('choosing a Google account in Store builds', () => {
  beforeEach(() => {
    vi.stubGlobal('__GOOGLE_WEB_CLIENT_ID__', googleClientId);
    vi.stubGlobal('__HOSTED_MCP_URL__', hostedMcpUrl);
  });

  it('requests an account choice, exchanges the code, and signs in to Firebase', async () => {
    const { getAuthToken, launchWebAuthFlow, updateTab } = mockChrome();
    const exchange = vi.fn(async (_url: URL, _request: RequestInit) => Response.json({ idToken: 'google-id-token' }));
    vi.stubGlobal('fetch', exchange);

    await expect(handleAccount({ type: 'accountGoogle' })).resolves.toEqual(signedIn);

    expect(getAuthToken).not.toHaveBeenCalled();
    const [flow] = launchWebAuthFlow.mock.calls[0];
    expect(flow).toMatchObject({ interactive: true });
    const url = new URL(flow.url);
    expect(url.origin).toBe('https://accounts.google.com');
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      client_id: googleClientId, prompt: 'select_account', redirect_uri: callbackUrl,
      response_type: 'code', code_challenge_method: 'S256', scope: 'openid email profile',
    });
    const [exchangeUrl, request] = exchange.mock.calls[0];
    expect(exchangeUrl.href).toBe('https://easydigest.example.test/auth/google/exchange');
    expect(request).toMatchObject({ method: 'POST', redirect: 'error', credentials: 'omit' });
    const body = JSON.parse(String(request.body));
    expect(body.code).toBe('google-code');
    expect(url.searchParams.get('code_challenge')).toBe(createHash('sha256').update(body.codeVerifier).digest('base64url'));
    expect(firebase.signIn).toHaveBeenCalledWith(firebase.auth, { idToken: 'google-id-token' });
    expect(updateTab).toHaveBeenCalledWith(17, { active: true });
  });

  it.each([
    undefined,
    callbackUrl + '?state=wrong-state&code=google-code',
    'https://unexpected.example.test/google?code=google-code',
  ])('stays signed out when the chooser is cancelled or the callback is invalid (%s)', async (result) => {
    const { launchWebAuthFlow, getAuthToken } = mockChrome();
    launchWebAuthFlow.mockResolvedValueOnce(result);
    const exchange = vi.fn();
    vi.stubGlobal('fetch', exchange);

    await expect(handleAccount({ type: 'accountGoogle' })).resolves.toMatchObject({ ok: false });
    expect(exchange).not.toHaveBeenCalled();
    expect(firebase.signIn).not.toHaveBeenCalled();
    expect(getAuthToken).not.toHaveBeenCalled();
  });
});
