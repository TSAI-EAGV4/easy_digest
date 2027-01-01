import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
} from 'firebase/auth/web-extension';
import type { AccountRequest, AccountStatus } from '../shared/account';
import type { AppError, Result } from '../shared/types';
import { chooseGoogleAccount, hostedGoogleClientId } from './googleSignIn';

let accountAuth: Auth | undefined;

function getAccountAuth() {
  if (accountAuth) return accountAuth;
  if (typeof __FIREBASE_WEB_CONFIG__ === 'undefined' || !__FIREBASE_WEB_CONFIG__) return undefined;

  const app = initializeApp(__FIREBASE_WEB_CONFIG__);
  const auth = initializeAuth(app, { persistence: indexedDBLocalPersistence });
  if (typeof __FIREBASE_AUTH_EMULATOR__ === 'string' && __FIREBASE_AUTH_EMULATOR__) {
    connectAuthEmulator(auth, __FIREBASE_AUTH_EMULATOR__, { disableWarnings: true });
  }
  accountAuth = auth;
  return accountAuth;
}

function googleAvailable() {
  if (typeof chrome === 'undefined') return false;
  if (hostedGoogleClientId()) {
    return typeof chrome.identity?.launchWebAuthFlow === 'function' && typeof chrome.identity?.getRedirectURL === 'function';
  }
  return typeof __GOOGLE_SIGN_IN_ENABLED__ !== 'undefined' && __GOOGLE_SIGN_IN_ENABLED__
    && typeof chrome.identity?.getAuthToken === 'function';
}

/** Undefined means this is an unconfigured local build. Null means signed out. */
export async function sessionAccountId(): Promise<string | null | undefined> {
  const auth = getAccountAuth();
  if (!auth) return undefined;
  await auth.authStateReady();
  return auth.currentUser?.uid ?? null;
}

/** Firebase builds require an active session for Ask and Debate. Local development can run without Firebase. */
export async function canUseAccountFeatures(): Promise<boolean> {
  return (await sessionAccountId()) !== null;
}

/** Bind a hosted connection to this account for its lifetime, including approval pauses. */
export async function hostedTokenProvider(expectedAccount?: string): Promise<(() => Promise<string>) | undefined> {
  const auth = getAccountAuth();
  if (!auth) return undefined;
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user || (expectedAccount !== undefined && user.uid !== expectedAccount)) return undefined;
  return async () => {
    if (auth.currentUser !== user) throw new Error('EasyDigest account changed.');
    const token = await user.getIdToken();
    if (auth.currentUser !== user) throw new Error('EasyDigest account changed.');
    return token;
  };
}

export async function isVerifiedResearchAccount(account: string): Promise<boolean> {
  const auth = getAccountAuth();
  await auth?.authStateReady();
  const user = auth?.currentUser;
  return user?.uid === account && user.emailVerified;
}

function accountStatus(auth?: Auth): AccountStatus {
  const user = auth?.currentUser;
  return {
    configured: !!auth,
    googleAvailable: !!auth && googleAvailable(),
    user: user ? { id: user.uid, email: user.email, emailVerified: user.emailVerified } : null,
  };
}

function errorCode(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
}

function accountError(error: unknown): AppError {
  switch (errorCode(error)) {
    case 'auth/invalid-email':
      return { code: 'unknown', message: 'Enter a valid email address.' };
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return { code: 'unknown', message: 'Choose a stronger password and try again.' };
    case 'auth/email-already-in-use':
    case 'auth/account-exists-with-different-credential':
      return { code: 'unknown', message: 'An account already uses this email. Sign in with the method you used before.' };
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return { code: 'unknown', message: 'Sign-in failed. Check your credentials or reset your password.' };
    case 'auth/user-disabled':
      return { code: 'unknown', message: 'This account is disabled.' };
    case 'auth/operation-not-allowed':
      return { code: 'server', message: 'This sign-in method is unavailable.' };
    case 'auth/network-request-failed':
      return { code: 'network', message: 'Couldn’t reach the sign-in service. Check your connection and try again.' };
    case 'auth/too-many-requests':
      return { code: 'rate_limit', message: 'Too many attempts. Wait a moment and try again.' };
    default:
      return { code: 'unknown', message: 'Couldn’t complete this account action. Try again.' };
  }
}

function fail(message: string): Result<AccountStatus> {
  return { ok: false, error: { code: 'unknown', message } };
}

export async function handleAccount(request: AccountRequest, sourceTabId?: number): Promise<Result<AccountStatus>> {
  try {
    const auth = getAccountAuth();
    if (!auth) {
      if (request.type === 'accountStatus') return { ok: true, data: accountStatus() };
      return fail('Account sign-in is unavailable in this build.');
    }
    await auth.authStateReady();

    switch (request.type) {
      case 'accountStatus': {
        const user = auth.currentUser;
        if (user && !user.emailVerified && navigator.onLine !== false) {
          await reload(user).catch(() => {});
        }
        break;
      }
      case 'accountGoogle': {
        if (!googleAvailable()) return fail('Google sign-in is unavailable in this build.');
        // A side panel has no sender tab. Capture its article before Chrome can open sign-in UI.
        const tabId = sourceTabId ?? (await chrome.tabs.query({ active: true, lastFocusedWindow: true }).catch(() => []))[0]?.id;
        const clientId = hostedGoogleClientId();
        if (clientId) {
          const result = await chooseGoogleAccount(clientId, __HOSTED_MCP_URL__);
          if (!result.ok) return result;
          await signInWithCredential(auth, GoogleAuthProvider.credential(result.data));
        } else {
          const result = await chrome.identity.getAuthToken({ interactive: true }).catch(() => undefined);
          if (!result?.token) return fail('Google sign-in did not finish. Check that you’re signed into Chrome and try again.');
          try {
            await signInWithCredential(auth, GoogleAuthProvider.credential(null, result.token));
          } catch (error) {
            await chrome.identity.removeCachedAuthToken({ token: result.token }).catch(() => {});
            throw error;
          }
        }
        if (tabId != null) {
          const tab = await chrome.tabs.update(tabId, { active: true }).catch(() => undefined);
          if (tab) await chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
        }
        break;
      }
      case 'accountEmail': {
        const email = request.email.trim();
        if (!email || !request.password) return fail('Enter your email address and password.');
        if (request.mode === 'create') await createUserWithEmailAndPassword(auth, email, request.password);
        else await signInWithEmailAndPassword(auth, email, request.password);
        break;
      }
      case 'accountReset': {
        const email = request.email.trim();
        if (!email) return fail('Enter your email address.');
        try {
          await sendPasswordResetEmail(auth, email);
        } catch (error) {
          // Give the same response whether or not the email has an account.
          if (errorCode(error) !== 'auth/user-not-found') throw error;
        }
        break;
      }
      case 'accountVerify': {
        const user = auth.currentUser;
        if (!user) return fail('Sign in to verify your email address.');
        if (!user.emailVerified) await sendEmailVerification(user);
        break;
      }
      case 'accountSignOut':
        await signOut(auth);
        if (!hostedGoogleClientId() && typeof chrome.identity?.clearAllCachedAuthTokens === 'function') {
          await chrome.identity.clearAllCachedAuthTokens().catch(() => {});
        }
        break;
    }

    return { ok: true, data: accountStatus(auth) };
  } catch (error) {
    return { ok: false, error: accountError(error) };
  }
}
