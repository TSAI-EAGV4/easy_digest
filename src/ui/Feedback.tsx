import { useEffect, useRef, useState } from 'preact/hooks';
import type { AccountStatus } from '../shared/account';
import { send, type Request } from '../shared/messages';
import { Account } from './Account';

type Category = NonNullable<Extract<Request, { type: 'submitFeedback' }>['category']>;
const CATEGORIES: Array<{ value: Category; label: string }> = [
  { value: 'bug', label: 'Something went wrong' },
  { value: 'suggestion', label: 'Idea or suggestion' },
  { value: 'praise', label: 'What works well' },
  { value: 'other', label: 'Other' },
];
const MAX_MESSAGE = 2_000;

export function Feedback() {
  const [account, setAccount] = useState<AccountStatus | null>(null);
  const [accountError, setAccountError] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<Category | ''>('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const lastAttempt = useRef<{ submissionId: string; accountId: string; message: string; category: Category | '' } | null>(null);

  async function refreshAccount() {
    setAccountError('');
    try {
      const result = await send({ type: 'accountStatus' });
      if (result.ok) setAccount(result.data);
      else setAccountError(result.error.message);
    } catch {
      setAccountError('Couldn’t check your sign-in. Try again.');
    }
  }

  useEffect(() => {
    if (__HOSTED_MCP_URL__) void refreshAccount();
  }, []);

  async function submit() {
    const user = account?.user;
    const text = message.trim();
    if (submitting.current || !user?.email || !text || text.length > MAX_MESSAGE) return;

    const previous = lastAttempt.current;
    const submissionId = previous?.accountId === user.id && previous.message === text && previous.category === category
      ? previous.submissionId
      : crypto.randomUUID();
    lastAttempt.current = { submissionId, accountId: user.id, message: text, category };
    submitting.current = true;
    setBusy(true);
    setError('');
    setSent(false);
    try {
      const result = await send({
        type: 'submitFeedback', accountId: user.id, submissionId, message: text, ...(category ? { category } : {}),
      });
      if (result.ok) {
        lastAttempt.current = null;
        setMessage('');
        setCategory('');
        setSent(true);
      } else {
        setError(result.error.message);
        if (result.error.code === 'sign_in') void refreshAccount();
      }
    } catch {
      setError('Couldn’t submit feedback. Try again.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (!__HOSTED_MCP_URL__) return <p class="ed-field-help">Feedback is unavailable in this build.</p>;
  if (accountError) {
    return (
      <div class="ed-settings">
        <p class="ed-field-help" role="alert">{accountError}</p>
        <button class="ed-btn" type="button" onClick={() => void refreshAccount()}>Try again</button>
      </div>
    );
  }
  if (!account) return <p class="ed-field-help" role="status">Checking sign-in…</p>;
  if (!account.user) return <Account signInFor="Feedback" onSignedIn={() => void refreshAccount()} />;
  if (!account.user.email) return <p class="ed-field-help">Use an account with an email address to submit feedback.</p>;

  return (
    <form class="ed-settings" aria-label="Send feedback" aria-busy={busy} onSubmit={(event) => {
      event.preventDefault();
      void submit();
    }}>
      <div class="ed-field">
        <label for="ed-feedback-email">Email</label>
        <input id="ed-feedback-email" class="ed-input" type="email" value={account.user.email} readOnly />
      </div>
      <div class="ed-field">
        <label for="ed-feedback-category">Category (optional)</label>
        <select id="ed-feedback-category" class="ed-select" value={category} disabled={busy} onChange={(event) => {
          setCategory(event.currentTarget.value as Category | '');
          setSent(false);
          setError('');
        }}>
          <option value="">Select a category</option>
          {CATEGORIES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div class="ed-field">
        <label for="ed-feedback-message">Your feedback</label>
        <textarea id="ed-feedback-message" class="ed-input ed-feedback-message" value={message} maxLength={MAX_MESSAGE}
          required disabled={busy} placeholder="What works well or could be better?" onInput={(event) => {
            setMessage(event.currentTarget.value);
            setSent(false);
            setError('');
          }} />
      </div>
      <p class="ed-field-help">Your email address and feedback will be sent to EasyDigest.</p>
      <button class="ed-btn is-primary" type="submit" disabled={busy || !message.trim()}>
        {busy ? 'Submitting…' : 'Submit feedback'}
      </button>
      {sent && <p class="ed-saved" role="status">Thanks for your feedback.</p>}
      {error && <p class="ed-field-help" role="alert">{error}</p>}
    </form>
  );
}
