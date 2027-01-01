import { useEffect, useRef, useState } from 'preact/hooks';
import type { AccountStatus } from '../shared/account';
import { REVIEWER_LIMIT_MESSAGE } from '../shared/types';
import { send, type ResearchUsage, type ResponseMap } from '../shared/messages';
import type { Result } from '../shared/types';
import { AnalyticsSettings } from './AnalyticsSettings';
import { PerformanceSettings } from './PerformanceSettings';

type AccountResponse = ResponseMap['accountStatus'];
type ReviewerAccess = Extract<ResponseMap['reviewerAccess'], { ok: true }>['data'];
type Mode = 'signIn' | 'create';

const UNAVAILABLE = 'EasyDigest could not reach its account service. Try again.';

function ResearchAllowance({ label, used, limit }: { label: string; used: number; limit: number }) {
  const remaining = Math.max(0, Math.min(limit, limit - used));
  const percent = limit > 0 ? (remaining / limit) * 100 : 0;
  return (
    <li class="ed-allowance-metric">
      <span class="ed-allowance-label">{label}</span>
      <strong class="ed-allowance-ring" style={{ '--remaining': `${percent}%` }}>{remaining}</strong>
      <span class="ed-allowance-total">of {limit} left</span>
    </li>
  );
}

export function Account({ onFinish, onReviewerEnabled, onBack, onSignedIn, signInFor }: {
  onFinish?: () => void;
  onReviewerEnabled?: () => void;
  onBack?: () => void;
  onSignedIn?: () => void;
  signInFor?: string;
}) {
  const forFeedback = signInFor === 'Feedback';
  const [account, setAccount] = useState<AccountStatus | null>(null);
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reviewer, setReviewer] = useState<{ id: string; access: ReviewerAccess } | null>(null);
  const [usage, setUsage] = useState<ResearchUsage | null>(null);
  const [usageRefresh, setUsageRefresh] = useState(0);
  const [usageLoading, setUsageLoading] = useState(false);
  const submitting = useRef(false);
  const emailInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void refresh();
  }, []);

  async function run<T>(action: () => Promise<Result<T>>, onSuccess: (data: T) => void, confirmation = '') {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await action();
      if (result.ok) {
        onSuccess(result.data);
        setNotice(confirmation);
      } else {
        setError(result.error.message);
      }
    } catch {
      setError(UNAVAILABLE);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const runAccountAction = (action: () => Promise<AccountResponse>, confirmation = '', afterSignIn?: () => void) => run(action, (data) => {
    setAccount(data);
    if (data.user) {
      setMode('signIn');
      if (data.user.email) setEmail(data.user.email);
    }
    setPassword('');
    if (data.user) afterSignIn?.();
  }, confirmation);

  function selectMode(next: Mode) {
    setMode(next);
    setPassword('');
    setError('');
    setNotice('');
  }

  function resetPassword() {
    if (!emailInput.current?.reportValidity()) return;
    void runAccountAction(
      () => send({ type: 'accountReset', email: email.trim() }),
      'If an account uses this email, a password reset link will arrive shortly.',
    );
  }

  const user = account?.user;
  const reviewerAccess = reviewer?.id === user?.id ? reviewer?.access : undefined;
  useEffect(() => {
    if (forFeedback || !__HOSTED_MCP_URL__ || !user?.emailVerified) return;
    const { id } = user;
    let current = true;
    send({ type: 'reviewerAccess' }).then((result) => {
      if (current) setReviewer(result.ok ? { id, access: result.data } : null);
    }).catch(() => { if (current) setReviewer(null); });
    return () => { current = false; };
  }, [forFeedback, user?.id, user?.emailVerified]);

  function enableReviewerAccess() {
    if (!user) return;
    void run(() => send({ type: 'enableReviewerAccess' }), (access) => {
      setReviewer({ id: user.id, access });
      if (access.active && access.remaining > 0) onReviewerEnabled?.();
    });
  }

  const hasHostedResearch = !forFeedback && !!__HOSTED_MCP_URL__ && !!user;
  useEffect(() => {
    if (!hasHostedResearch) {
      setUsage(null);
      setUsageLoading(false);
      return;
    }
    let current = true;
    setUsage(null);
    setUsageLoading(true);
    send({ type: 'researchUsage' }).then((result) => {
      if (current && result.ok) setUsage(result.data);
    }).catch(() => {}).finally(() => { if (current) setUsageLoading(false); });
    return () => { current = false; };
  }, [hasHostedResearch, user?.id, user?.emailVerified, usageRefresh]);

  const refresh = () => runAccountAction(() => send({ type: 'accountStatus' }));
  const researchDetails = !!__HOSTED_MCP_URL__ && (
    <div class="ed-field ed-account-details">
      <p class="ed-field-help">
        {!user && 'Ask and Debate share a daily web research allowance. '}
        Web research sends search queries and source URLs to EasyDigest and Exa.
      </p>
      <p class="ed-field-help">Saved chats and debates stay in this Chrome profile. While you’re signed in, EasyDigest stores daily feature-use and research counts for your account.</p>
    </div>
  );

  return (
    <section class="ed-settings ed-account" aria-labelledby="ed-account-title" aria-busy={busy}>
      <h2 id="ed-account-title">{signInFor ? `Sign in to use ${signInFor}` : 'EasyDigest account'}</h2>
      {account?.configured && !user && (
        <p class="ed-settings-sub">{forFeedback ? 'Sign in or create an EasyDigest account to send feedback.' : 'Sign in or create an account to use Ask and Debate. Digest works without an account.'}</p>
      )}
      {!user && !forFeedback && researchDetails}
      {!account && busy && <p class="ed-field-help" role="status">Checking sign-in…</p>}
      {!account && !busy && <button class="ed-btn" onClick={refresh}>Try again</button>}
      {account && !account.configured && <p class="ed-field-help">Sign-in is unavailable in this build.</p>}

      {account?.configured && !user && (
        <>
          {account.googleAvailable && (
            <div class="ed-field">
              <button class="ed-btn" disabled={busy} onClick={() => runAccountAction(() => send({ type: 'accountGoogle' }), '', onSignedIn)}>
                Sign in with Google
              </button>
            </div>
          )}
          <div class="ed-field">
            <div class="ed-segment" role="group" aria-label="Email account action">
              <button type="button" disabled={busy} aria-pressed={mode === 'signIn'} onClick={() => selectMode('signIn')}>Sign in</button>
              <button type="button" disabled={busy} aria-pressed={mode === 'create'} onClick={() => selectMode('create')}>New account</button>
            </div>
          </div>
          <form onSubmit={(event) => {
            event.preventDefault();
            void runAccountAction(
              () => send({ type: 'accountEmail', mode, email: email.trim(), password }),
              mode === 'create' ? 'Account created.' : '',
              onSignedIn,
            );
          }}>
            <div class="ed-field">
              <label for="ed-account-email">Email</label>
              <input
                ref={emailInput}
                id="ed-account-email"
                class="ed-input"
                type="email"
                autocomplete="username"
                required
                disabled={busy}
                value={email}
                onInput={(event) => setEmail(event.currentTarget.value)}
              />
            </div>
            <div class="ed-field">
              <label for="ed-account-password">Password</label>
              <input
                id="ed-account-password"
                class="ed-input"
                type="password"
                autocomplete={mode === 'create' ? 'new-password' : 'current-password'}
                required
                disabled={busy}
                value={password}
                onInput={(event) => setPassword(event.currentTarget.value)}
              />
            </div>
            <div class="ed-settings-actions">
              <button class="ed-btn is-primary" type="submit" disabled={busy}>
                {mode === 'create' ? 'Create account' : 'Sign in with email'}
              </button>
              {mode === 'signIn' && <button class="ed-btn" type="button" disabled={busy} onClick={resetPassword}>Reset password</button>}
            </div>
          </form>
        </>
      )}

      {user && (
        <>
          <p class="ed-field-help ed-account-identity">{user.email ? <>Signed in as <strong>{user.email}</strong>.</> : 'Signed in.'}</p>
          {!user.emailVerified && <p class="ed-field-help">Verify your email address to confirm this account.</p>}
          <div class="ed-settings-actions">
            {!user.emailVerified && (
              <>
                <button class="ed-btn is-primary" disabled={busy} onClick={() => runAccountAction(
                  () => send({ type: 'accountVerify' }),
                  'Check your inbox for a verification link.',
                )}>Send verification email</button>
                <button class="ed-btn" disabled={busy} onClick={refresh}>Refresh status</button>
              </>
            )}
            <button class="ed-btn" disabled={busy} onClick={() => runAccountAction(() => send({ type: 'accountSignOut' }))}>Sign out</button>
            {signInFor && <button class="ed-btn is-primary" disabled={busy} onClick={onSignedIn}>Continue to {signInFor}</button>}
          </div>
        </>
      )}

      {reviewerAccess?.enabled && (
        <div class="ed-field" aria-live="polite">
          <strong>Reviewer model access</strong>
          <p class="ed-field-help">
            {reviewerAccess.remaining === 0 ? REVIEWER_LIMIT_MESSAGE :
              `${reviewerAccess.remaining} model requests left for GPT-6 Luna.`}
          </p>
          {reviewerAccess.remaining > 0 && (
            <>
              <p class="ed-field-help">When you use reviewer access, EasyDigest sends the content you choose and your questions through its hosted service to OpenAI.</p>
              {reviewerAccess.active ? (
                onBack ? <button class="ed-btn" disabled={busy} onClick={onReviewerEnabled}>Continue to Settings</button> :
                  <p class="ed-field-help">Reviewer access is active for this Chrome profile.</p>
              ) : (
                <button class="ed-btn is-primary" disabled={busy} onClick={enableReviewerAccess}>Continue with reviewer access</button>
              )}
            </>
          )}
        </div>
      )}

      {hasHostedResearch && (
        <section class="ed-allowance" aria-labelledby="ed-allowance-title">
          <h3 id="ed-allowance-title">Web research allowance</h3>
          <p class="ed-field-help">Daily allowance shared by Ask and Debate.</p>
          <div aria-live="polite">
            {usage ? (
              <>
                <ul class="ed-allowance-metrics" role="list">
                  <ResearchAllowance label="Searches" {...usage.searches} />
                  <ResearchAllowance label="Source reads" {...usage.source_reads} />
                </ul>
                {!usage.available && <p class="ed-allowance-paused">Web research is currently paused for this account.</p>}
              </>
            ) : <p class="ed-field-help">{usageLoading ? 'Checking allowance…' : 'Couldn’t check your allowance.'}</p>}
          </div>
          <div class="ed-allowance-footer">
            {usage && (
              <p class="ed-field-help">
                Resets <time dateTime={usage.resets_at}>{new Date(usage.resets_at).toLocaleString([], {
                  month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
                })}</time>.
              </p>
            )}
            <button class="ed-btn is-small" disabled={usageLoading} onClick={() => setUsageRefresh((n) => n + 1)}>Refresh allowance</button>
          </div>
        </section>
      )}
      {user && researchDetails}
      {hasHostedResearch && <AnalyticsSettings key={user?.id} />}
      {hasHostedResearch && user && <PerformanceSettings key={user.id} />}
      {account && busy && <p class="ed-field-help" role="status">Working…</p>}
      {notice && <p class="ed-saved" role="status">{notice}</p>}
      {error && <p class="ed-field-help" role="alert">{error}</p>}
      {(onBack || onFinish) && (
        <div class="ed-settings-actions">
          <button class="ed-btn" disabled={!!account && busy} onClick={onBack || onFinish}>
            {onBack ? 'Back to model setup' : user ? 'Continue to Settings' : 'Continue without signing in'}
          </button>
        </div>
      )}
    </section>
  );
}
