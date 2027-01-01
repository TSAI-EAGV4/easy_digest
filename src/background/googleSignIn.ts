import type { Result } from '../shared/types';

export function hostedGoogleClientId(): string {
  return typeof __GOOGLE_WEB_CLIENT_ID__ === 'string' ? __GOOGLE_WEB_CLIENT_ID__ : '';
}

export async function chooseGoogleAccount(clientId: string, hostedMcpUrl: string): Promise<Result<string>> {
  const redirect = new URL(chrome.identity.getRedirectURL('google'));
  const state = crypto.randomUUID();
  const verifier = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirect.href,
    response_type: 'code',
    scope: 'openid email profile',
    prompt: 'select_account',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString();

  const completed = await chrome.identity.launchWebAuthFlow({ url: url.href, interactive: true }).catch(() => undefined);
  const callback = completed && URL.canParse(completed) ? new URL(completed) : undefined;
  const code = callback?.searchParams.get('code');
  if (!code || callback?.origin !== redirect.origin || callback.pathname !== redirect.pathname ||
    callback.searchParams.get('state') !== state || callback.searchParams.has('error')) {
    return { ok: false, error: { code: 'unknown', message: 'Google sign-in did not finish. Choose Sign in with Google to try again.' } };
  }

  try {
    const response = await fetch(new URL('/auth/google/exchange', hostedMcpUrl), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, codeVerifier: verifier }),
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
    if (response.ok) {
      const data = await response.json();
      if (typeof data?.idToken === 'string' && data.idToken) return { ok: true, data: data.idToken };
    }
  } catch {
    return { ok: false, error: { code: 'network', message: 'Couldn’t reach EasyDigest’s sign-in service. Try again.' } };
  }
  return { ok: false, error: { code: 'server', message: 'EasyDigest couldn’t finish Google sign-in. Try again.' } };
}
