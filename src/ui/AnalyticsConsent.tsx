import { useEffect, useRef, useState } from 'preact/hooks';
import { send } from '../shared/messages';

interface SharingOffer {
  analytics: boolean;
  performance: boolean;
  next: () => void;
}

/** Offer the optional sharing choices after setup in one place. */
export function useAnalyticsConsent() {
  const [sharing, setSharing] = useState<SharingOffer | null>(null);

  async function offer(next: () => void, needsSavedKey = false) {
    const keys = needsSavedKey ? await send({ type: 'modelKeyStatus' }).catch(() => null) : null;
    if (!needsSavedKey || (keys?.ok && (keys.data.openai || keys.data.anthropic))) {
      const [analyticsStatus, performanceStatus] = await Promise.all([
        send({ type: 'analyticsStatus' }).catch(() => null),
        send({ type: 'performanceStatus' }).catch(() => null),
      ]);
      const undecided = (result: typeof analyticsStatus) =>
        result?.ok && result.data.available && !result.data.enabled && result.data.consentRequired === true;
      const analytics = !!undecided(analyticsStatus);
      const performance = !!undecided(performanceStatus);
      if (analytics || performance) {
        setSharing({ analytics, performance, next });
        return;
      }
    }
    next();
  }

  const prompt = sharing && <AnalyticsConsent sharing={sharing} onFinish={() => {
    setSharing(null);
    sharing.next();
  }} />;
  return { offer, prompt };
}

function AnalyticsConsent({ sharing, onFinish }: { sharing: SharingOffer; onFinish: () => void }) {
  const [analytics, setAnalytics] = useState(sharing.analytics);
  const [performance, setPerformance] = useState(sharing.performance);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => { heading.current?.focus(); }, []);

  async function choose(start: boolean) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    const requests = [];
    if (sharing.analytics) requests.push({ type: 'setAnalytics' as const, enabled: start && analytics });
    if (sharing.performance) requests.push({ type: 'setPerformance' as const, enabled: start && performance });
    const saved = await Promise.all(requests.map(async (request) => {
      const result = await send(request).catch(() => null);
      return result?.ok && result.data.enabled === request.enabled;
    }));
    if (!start || saved.every(Boolean)) {
      onFinish();
      return;
    }
    pending.current = false;
    setBusy(false);
    setError('Couldn’t save all your choices. Try again or choose Not now.');
  }

  return (
    <section class="ed-settings ed-analytics-prompt" aria-labelledby="ed-analytics-prompt-title">
      <h2 id="ed-analytics-prompt-title" tabIndex={-1} ref={heading}>Help improve EasyDigest</h2>
      <p class="ed-field-help">
        Choose what to share while you’re signed in. Sharing starts when you click Start sharing. You can change your choices in Settings anytime.
      </p>
      {sharing.analytics && <div class="ed-field">
        <label class="ed-check">
          <input type="checkbox" checked={analytics} disabled={busy} aria-describedby="ed-analytics-prompt-help"
            onChange={(event) => setAnalytics(event.currentTarget.checked)} />
          <span>Share feature usage with Google Analytics</span>
        </label>
        <p id="ed-analytics-prompt-help" class="ed-field-help">
          Google receives feature events and a resettable identifier. This helps us see which features people use.
        </p>
      </div>}
      {sharing.performance && <div class="ed-field">
        <label class="ed-check">
          <input type="checkbox" checked={performance} disabled={busy} aria-describedby="ed-performance-prompt-help"
            onChange={(event) => setPerformance(event.currentTarget.checked)} />
          <span>Share performance metrics with EasyDigest</span>
        </label>
        <p id="ed-performance-prompt-help" class="ed-field-help">
          EasyDigest counts views, saved results, model requests, and tokens to improve speed and lower model costs.
          These counts exclude article text, page addresses, prompts, and keys.
        </p>
      </div>}
      <div class="ed-analytics-prompt-actions">
        <button class="ed-btn is-primary" type="button" disabled={busy || (!analytics && !performance)}
          onClick={() => void choose(true)}>Start sharing</button>
        <button class="ed-btn is-small" type="button" disabled={busy} onClick={() => void choose(false)}>Not now</button>
      </div>
      {busy && <p class="ed-field-help" role="status">Saving your choices…</p>}
      {error && <p class="ed-field-help" role="alert">{error}</p>}
    </section>
  );
}
