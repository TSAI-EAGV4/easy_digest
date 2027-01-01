import { useEffect, useRef, useState } from 'preact/hooks';
import { send } from '../shared/messages';

/** Offer sharing after setup when the account has yet to make a choice. */
export function useAnalyticsConsent() {
  const [continuation, setContinuation] = useState<(() => void) | null>(null);

  async function offer(next: () => void, needsSavedKey = false) {
    const keys = needsSavedKey ? await send({ type: 'modelKeyStatus' }).catch(() => null) : null;
    if (!needsSavedKey || (keys?.ok && (keys.data.openai || keys.data.anthropic))) {
      const result = await send({ type: 'analyticsStatus' }).catch(() => null);
      if (result?.ok && result.data.available && !result.data.enabled && result.data.consentRequired) {
        setContinuation(() => next);
        return;
      }
    }
    next();
  }

  const prompt = continuation && <AnalyticsConsent onFinish={() => {
    setContinuation(null);
    continuation();
  }} />;
  return { offer, prompt };
}

function AnalyticsConsent({ onFinish }: { onFinish: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => { heading.current?.focus(); }, []);

  async function choose(enabled: boolean) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    const result = await send({ type: 'setAnalytics', enabled }).catch(() => null);
    if (!enabled || (result?.ok && result.data.enabled)) {
      onFinish();
      return;
    }
    pending.current = false;
    setBusy(false);
    setError('Couldn’t start sharing. Try again or choose Not now.');
  }

  return (
    <section class="ed-settings ed-analytics-prompt" aria-labelledby="ed-analytics-prompt-title">
      <h2 id="ed-analytics-prompt-title" tabIndex={-1} ref={heading}>Help improve EasyDigest</h2>
      <p class="ed-field-help">
        Share basic feature usage with Google Analytics so we can see what people use and where to focus improvements.
        Google receives feature events and a resettable identifier while you’re signed in.
        You can turn sharing off in Settings anytime.
      </p>
      <div class="ed-analytics-prompt-actions">
        <button class="ed-btn is-primary" type="button" disabled={busy} onClick={() => void choose(true)}>Start sharing</button>
        <button class="ed-btn is-small" type="button" disabled={busy} onClick={() => void choose(false)}>Not now</button>
      </div>
      {busy && <p class="ed-field-help" role="status">Saving your choice…</p>}
      {error && <p class="ed-field-help" role="alert">{error}</p>}
    </section>
  );
}
