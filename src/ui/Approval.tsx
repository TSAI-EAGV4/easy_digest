// The card that asks the user before the agent changes the library of debates. The server has
// already checked the change; the card shows what it will do, from the call's own arguments.

import type { ComponentChildren } from 'preact';
import type { AskStep } from '../shared/types';

export type ApprovalStep = Extract<AskStep, { type: 'approval' }>;

interface SourceLike {
  title: string;
  name?: string;
  url: string;
  side: string;
  position: string;
}

/** The tool call that waits for the user, if there is one. */
export function pendingApproval(steps: AskStep[]): ApprovalStep | undefined {
  return steps.find((s): s is ApprovalStep => s.type === 'approval' && s.approved === undefined);
}

/** With the names an older server used. */
export const SIDES: Record<string, string> = { yes: 'Yes', no: 'No', depends: 'It depends', for: 'Yes', against: 'No', mixed: 'It depends' };
const TEXTS: Record<string, string> = { common_ground: 'They agree that', still_disputed: 'They disagree about', left_out: "Your article doesn't mention" };
const host = (url: string) => (URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : url);
const plural = (n: number) => `${n} source${n === 1 ? '' : 's'}`;

function Voice({ side, position, children }: { side: string; position: string; children: ComponentChildren }) {
  return (
    <li>
      <span class={`ed-side is-${side}`}>{SIDES[side] ?? side}</span> {children}
      <small>{position}</small>
    </li>
  );
}

const Voices = ({ sources }: { sources: SourceLike[] }) => (
  <>
    {sources.map((s) => (
      <Voice key={s.url} side={s.side} position={s.position}>
        <a href={s.url} target="_blank" rel="noopener noreferrer">
          {s.name ?? host(s.url)}
        </a>
      </Voice>
    ))}
  </>
);

/** What the call will do: a headline and the details. */
function describe({ name, args, before }: ApprovalStep): [string, ComponentChildren] {
  const a = args as any;
  const old = before as { question: string; sources: SourceLike[] } | undefined;
  if (name === 'save_debate') {
    return [
      'Save this debate?',
      <>
        <blockquote>{a.question}</blockquote>
        <ul>
          <Voice side={a.page_side} position={a.page_position}>
            <b>Your article</b>
          </Voice>
          <Voices sources={a.sources} />
        </ul>
      </>,
    ];
  }
  if (name === 'delete_debate' && old) {
    return [`Delete debate ${a.debate_id} for good?`, <blockquote>{`${old.question} (${plural(old.sources.length)})`}</blockquote>];
  }
  if (name === 'update_debate' && old) {
    const removed = (a.remove_urls ?? []) as string[];
    return [
      `Change debate ${a.debate_id}?`,
      <>
        <blockquote>{old.question}</blockquote>
        <ul>
          {removed.map((url) => (
            <li key={url}>
              <b>Remove</b> <s>{old.sources.find((s) => s.url === url)?.title ?? url}</s>
            </li>
          ))}
          {a.add_sources?.length > 0 && (
            <li>
              <b>Add {plural(a.add_sources.length)}</b>
            </li>
          )}
          <Voices sources={a.add_sources ?? []} />
          {Object.keys(TEXTS)
            .filter((k) => a[k])
            .map((k) => (
              <li key={k}>
                <b>New text: {TEXTS[k]}</b>
                <small>{a[k]}</small>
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
