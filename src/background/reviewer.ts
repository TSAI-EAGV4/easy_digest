import type { ReviewerAccess } from '../shared/messages';
import type { Result } from '../shared/types';
import { hostedTokenProvider, sessionAccountId } from './account';

export const REVIEWER_MODEL = 'gpt-6-luna';
const OPT_IN = 'reviewerModelAccount';
const disabled = { enabled: false, active: false, remaining: 0 };

export interface ReviewerConnection {
  url: string;
  token: () => Promise<string>;
}

async function reviewerSession() {
  if (typeof __HOSTED_MCP_URL__ !== 'string' || !__HOSTED_MCP_URL__) return;
  const account = await sessionAccountId();
  if (!account) return;
  const token = await hostedTokenProvider();
  if (!token || (await sessionAccountId()) !== account) return;
  return { account, connection: { url: new URL('/reviewer/model', __HOSTED_MCP_URL__).href, token } };
}

export async function reviewerConnection(): Promise<ReviewerConnection | undefined> {
  const optIn = (await chrome.storage.local.get(OPT_IN))[OPT_IN];
  if (!optIn) return;
  const session = await reviewerSession();
  if (session?.account === optIn) return session?.connection;
}

export async function reviewerAccess(enable = false): Promise<Result<ReviewerAccess>> {
  try {
    const session = await reviewerSession();
    if (!session) return { ok: true, data: disabled };
    const { account, connection } = session;
    const response = await fetch(connection.url, {
      headers: { authorization: `Bearer ${await connection.token()}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 403 || response.status === 404) return { ok: true, data: disabled };
    if (!response.ok) throw new Error('Reviewer availability request failed.');
    const { enabled, remaining } = await response.json();
    if (enabled !== true || !Number.isSafeInteger(remaining) || remaining < 0) {
      throw new Error('Invalid reviewer availability response.');
    }
    if ((await sessionAccountId()) !== account) return { ok: true, data: disabled };
    if (enable && remaining > 0) await chrome.storage.local.set({ [OPT_IN]: account });
    const active = (await chrome.storage.local.get(OPT_IN))[OPT_IN] === account;
    return { ok: true, data: { enabled, active, remaining } };
  } catch {
    return { ok: false, error: { code: 'server', message: 'Could not check EasyDigest reviewer access. Try again.' } };
  }
}
