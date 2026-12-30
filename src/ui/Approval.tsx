// The card that asks the user before the agent changes something in the research library.
// It shows exactly what the tool call will do, from the call's own arguments.

import type { ComponentChildren } from 'preact';
import type { AskStep } from '../shared/types';

export type ApprovalStep = Extract<AskStep, { type: 'approval' }>;

interface FindingLike {
  id?: string;
  claim?: string;
  verdict?: string;
  evidence?: string;
  sources?: Array<{ title?: string; url?: string }>;
}

/** The tool call that waits for the user, if there is one. */
export function pendingApproval(steps: AskStep[]): ApprovalStep | undefined {
  return steps.find((s): s is ApprovalStep => s.type === 'approval' && s.approved === undefined);
}

const FIELDS = ['claim', 'verdict', 'evidence', 'sources'] as const;
const list = (v: unknown): FindingLike[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
const text = (v: unknown): string => (Array.isArray(v) ? list(v).map((s: any) => s.url).join(', ') || 'none' : String(v ?? ''));

/** What the call will do: a headline and the details. */
function describe({ name, args, before }: ApprovalStep): [string, ComponentChildren] {
  const a = (args ?? {}) as any;
  const old = (before ?? {}) as FindingLike;
  if (name === 'save_findings') {
    const items = list(a.findings);
    return [
      `Save ${items.length} finding${items.length === 1 ? '' : 's'} to your library?`,
      <ul>
        {items.map((f, i) => (
          <li key={i}>
            <span class={`ed-verdict is-${f.verdict}`}>{text(f.verdict)}</span> {text(f.claim)}
            <small>
              {text(f.evidence)} ({list(f.sources).length} source{list(f.sources).length === 1 ? '' : 's'})
            </small>
          </li>
        ))}
      </ul>,
    ];
  }
  if (name === 'delete_finding') return [`Delete ${text(a.finding_id)} for good?`, <blockquote>{text(old.claim)}</blockquote>];
  if (name === 'update_finding') {
    return [
      `Change ${text(a.finding_id)}?`,
      <>
        <blockquote>{text(old.claim)}</blockquote>
        <ul>
          {FIELDS.filter((k) => a[k] != null).map((k) => (
            <li key={k}>
              <b>{k}</b>: <s>{text(old[k])}</s> → {text(a[k])}
            </li>
          ))}
        </ul>
      </>,
    ];
  }
  return [`Allow ${name}?`, <pre>{JSON.stringify(args, null, 2)}</pre>];
}

export function Approval({ step, onDecide }: { step: ApprovalStep; onDecide: (approved: boolean) => void }) {
  const [title, details] = describe(step);
  return (
    <div class="ed-approval" role="group" aria-label={title} data-testid="approval">
      <h4>{title}</h4>
      <div class="ed-approval-body">{details}</div>
      <div class="ed-approval-actions">
        <button class="ed-btn is-primary" data-testid="approve" onClick={() => onDecide(true)}>
          Approve
        </button>
        <button class="ed-btn" data-testid="decline" onClick={() => onDecide(false)}>
          Decline
        </button>
        <span class="ed-ask-hint">Nothing changes until you decide.</span>
      </div>
    </div>
  );
}
