// "Behind the scenes": everything that led to an Ask answer, as one timeline from the first
// LLM call to the final answer. LLM calls (request, response) and tool calls (input, output)
// are separate cards; readable first, with the exact JSON one click away.

import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { readRequest, readResponse, type Entry, type EntryKind } from '../shared/exchange';
import type { AskStep } from '../shared/types';

type ModelStep = Extract<AskStep, { type: 'model' }>;
type ToolStep = Extract<AskStep, { type: 'tool' }>;

/** One card of the timeline: a model call, or a tool run with the model call that asked for it. */
type Card = { kind: 'llm'; n: number; step: ModelStep } | { kind: 'tool'; n: number; from: number; step: ToolStep };

/** The steps in the order they happened, LLM calls and tool calls counted separately. */
export function timeline(steps: AskStep[]): Card[] {
  const cards: Card[] = [];
  let llm = 0;
  let tool = 0;
  for (const step of steps) {
    if (step.type === 'model') cards.push({ kind: 'llm', n: ++llm, step });
    else if (step.type === 'tool') cards.push({ kind: 'tool', n: ++tool, from: llm, step });
  }
  return cards;
}

/** The accepted give_answer call: the end of the run. */
const isFinal = (c: Card) => c.kind === 'tool' && c.step.name === 'give_answer' && c.step.result.ok;

const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;
const secs = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

const KIND_LABELS: Record<EntryKind, string> = {
  user: 'You',
  text: 'Model',
  thinking: 'Model reasoning',
  call: 'Model calls tool',
  result: 'Tool result',
};

// ---------- Pieces ----------

const TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/g;

/** Pretty-printed JSON with colours. */
function Json({ value }: { value: unknown }) {
  const text = JSON.stringify(value, null, 2) ?? 'null';
  const out: ComponentChildren[] = [];
  let at = 0;
  for (const m of text.matchAll(TOKEN)) {
    out.push(text.slice(at, m.index));
    const cls = m[2] ? 'is-key' : m[1] ? 'is-string' : 'is-literal';
    out.push(<span class={cls}>{m[1] ?? m[0]}</span>, m[2] ?? '');
    at = m.index + m[0].length;
  }
  out.push(text.slice(at));
  return <pre class="ed-json">{out}</pre>;
}

const Body = ({ value }: { value: unknown }) => (typeof value === 'string' ? <p class="ed-plain">{value}</p> : <Json value={value} />);

/** A row that opens; its content is only drawn while open. */
function Fold(props: { class?: string; testId?: string; summary: ComponentChildren; children: () => ComponentChildren }) {
  const [open, setOpen] = useState(false);
  return (
    <div class={`ed-fold ${props.class ?? ''}${open ? ' is-open' : ''}`} data-testid={props.testId}>
      <button class="ed-fold-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span class="ed-fold-arrow" aria-hidden="true" />
        {props.summary}
      </button>
      {open && <div class="ed-fold-body">{props.children()}</div>}
    </div>
  );
}

/** Readable view, or the exact JSON with a copy button. */
function ReadableOrRaw(props: { raw: unknown; copy: (text: string) => void; children: ComponentChildren }) {
  const [raw, setRaw] = useState(false);
  return (
    <>
      <div class="ed-raw-bar">
        <div class="ed-tabs is-small" role="tablist" aria-label="Format">
          <button role="tab" aria-selected={!raw} onClick={() => setRaw(false)}>
            Readable
          </button>
          <button role="tab" aria-selected={raw} data-testid="raw-json" onClick={() => setRaw(true)}>
            Exact JSON
          </button>
        </div>
        <span class="ed-spacer" />
        <button class="ed-link-btn" onClick={() => props.copy(JSON.stringify(props.raw, null, 2))}>
          Copy JSON
        </button>
      </div>
      {raw ? <Json value={props.raw} /> : props.children}
    </>
  );
}

function EntryRow({ entry, isNew }: { entry: Entry; isNew?: boolean }) {
  return (
    <div class={`ed-entry is-${entry.kind}${isNew ? ' is-new' : ''}`} data-testid="entry">
      <div class="ed-entry-head">
        <span class="ed-entry-kind">{KIND_LABELS[entry.kind]}</span>
        {entry.name && <code>{entry.name}</code>}
        {isNew && <span class="ed-new">new</span>}
      </div>
      <Body value={entry.body} />
    </div>
  );
}

/** One line saying what the model decided to do. */
function decision(step: ModelStep): ComponentChildren {
  if (step.error) return <span class="ed-bad">Failed: {step.error}</span>;
  if (!step.calls.length) return 'Replied in plain text';
  return (
    <>
      {step.calls.some((c) => c.name !== 'give_answer') ? 'Asks to run ' : 'Ready to answer with '}
      {step.calls.map((c, i) => (
        <span key={c.id}>
          {i > 0 && ', '}
          <code>{c.name}</code>
        </span>
      ))}
    </>
  );
}

// ---------- Cards ----------

/** A numbered step on the timeline. */
function StepCard(props: { step: number; kind: string; testId: string; label: string; name?: string; note: ComponentChildren; stats?: string; children?: ComponentChildren }) {
  return (
    <li class={`ed-tl is-${props.kind}`} data-testid={props.testId}>
      <span class="ed-tl-dot">{props.step}</span>
      <section class="ed-call">
        <header class="ed-call-head">
          <span class="ed-tl-label">{props.label}</span>
          {props.name && <code>{props.name}</code>}
          {props.stats && <span class="ed-call-stats">{props.stats}</span>}
          <p class="ed-tl-note">{props.note}</p>
        </header>
        {props.children}
      </section>
    </li>
  );
}

const row = (stage: string, text: ComponentChildren) => (
  <>
    <span class="ed-stage">{stage}</span>
    <span class="ed-fold-text">{text}</span>
  </>
);

function LlmCard(props: { step: number; n: number; model: ModelStep; before: number; copy: (text: string) => void }) {
  const { model, before } = props;
  const req = readRequest(model.exchange.request ?? {});
  const fresh = req.count - before;
  return (
    <StepCard
      step={props.step}
      kind="llm"
      testId="llm-call"
      label={`LLM call ${props.n}`}
      note={props.n === 1 ? 'Your question goes to the model.' : 'The whole conversation goes to the model again, with what is new since its last call.'}
      stats={`${plural(model.usage.input, 'token')} in · ${model.usage.output.toLocaleString()} out · ${secs(model.ms)}`}
    >
      <Fold
        testId="call-request"
        summary={row(
          'Request',
          <>
            System prompt + {plural(req.tools.length, 'tool')} + {plural(req.count, 'message')}
            {before > 0 && fresh > 0 && <span class="ed-new">{fresh} new</span>}
          </>,
        )}
      >
        {() => (
          <ReadableOrRaw raw={model.exchange.request} copy={props.copy}>
            <p class="ed-endpoint">
              <code>{model.exchange.endpoint}</code>
            </p>
            <Fold summary={<span class="ed-fold-text">Settings: {String(req.settings.model ?? '')}</span>}>{() => <Json value={req.settings} />}</Fold>
            <Fold summary={<span class="ed-fold-text">System prompt</span>}>{() => <Body value={req.system} />}</Fold>
            <Fold summary={<span class="ed-fold-text">{plural(req.tools.length, 'tool')} the model may use</span>}>
              {() =>
                req.tools.map((t) => (
                  <Fold
                    key={t.name}
                    summary={
                      <span class="ed-fold-text">
                        <code>{t.name}</code> {t.description}
                      </span>
                    }
                  >
                    {() => <Json value={t.schema} />}
                  </Fold>
                ))
              }
            </Fold>
            <h5>
              Conversation so far
              {before > 0 && <span> · everything is sent again, plus what is marked new</span>}
            </h5>
            {req.entries.map((e, i) => (
              <EntryRow key={i} entry={e} isNew={before > 0 && e.index >= before} />
            ))}
          </ReadableOrRaw>
        )}
      </Fold>
      <Fold testId="call-response" summary={row('Response', decision(model))}>
        {() => (
          <ReadableOrRaw raw={model.exchange.response} copy={props.copy}>
            {model.error ? <Body value={model.exchange.response ?? model.error} /> : readResponse(model.exchange.response).map((e, i) => <EntryRow key={i} entry={e} />)}
          </ReadableOrRaw>
        )}
      </Fold>
    </StepCard>
  );
}

function JsonFold(props: { stage: string; text: ComponentChildren; value: unknown; copy: (text: string) => void }) {
  return (
    <Fold summary={row(props.stage, props.text)}>
      {() => (
        <>
          <Json value={props.value} />
          <button class="ed-link-btn" onClick={() => props.copy(JSON.stringify(props.value, null, 2))}>
            Copy JSON
          </button>
        </>
      )}
    </Fold>
  );
}

export function Inspector(props: {
  steps: AskStep[];
  /** Messages already sent by the last call of the previous question in this chat. */
  before: number;
  running: boolean;
  copy: (text: string) => void;
  /** One line about a tool call's arguments, and about its result. */
  toolInput: (t: ToolStep) => string;
  toolOutput: (t: ToolStep) => string;
  answerTitle?: string;
  onShowAnswer: () => void;
}) {
  const cards = timeline(props.steps);
  const models = cards.flatMap((c) => (c.kind === 'llm' ? [c.step] : []));
  const toolCount = cards.filter((c) => c.kind === 'tool' && !isFinal(c)).length;
  const sum = (f: (m: ModelStep) => number) => models.reduce((n, m) => n + f(m), 0);
  let before = props.before;
  return (
    <div class="ed-inspector" data-testid="inspector">
      <p class="ed-inspector-sum" data-testid="inspector-sum">
        <b>{plural(models.length, 'LLM call')}</b> · <b>{plural(toolCount, 'tool call')}</b>
        {cards.some(isFinal) && ' · final answer'} · {sum((m) => m.usage.input).toLocaleString()} tokens in · {sum((m) => m.usage.output).toLocaleString()} out
      </p>
      <ol class="ed-timeline">
        {cards.map((c, i) => {
          if (c.kind === 'llm') {
            const sentBefore = before;
            before = messageCount(c.step);
            return <LlmCard key={i} step={i + 1} n={c.n} model={c.step} before={sentBefore} copy={props.copy} />;
          }
          const t = c.step;
          if (isFinal(c)) {
            return (
              <StepCard key={i} step={i + 1} kind="final" testId="final-answer" label="Final answer" name={t.name} note={`LLM call ${c.from} had enough to answer. The answer passed the format check, so the run ends here.`}>
                <JsonFold stage="Answer" text={props.answerTitle ?? props.toolInput(t)} value={t.args} copy={props.copy} />
                <button class="ed-link-btn ed-tl-link" onClick={props.onShowAnswer}>
                  See the answer
                </button>
              </StepCard>
            );
          }
          return (
            <StepCard
              key={i}
              step={i + 1}
              kind={t.result.ok ? 'tool' : 'tool is-error'}
              testId="tool-call"
              label={`Tool call ${c.n}`}
              name={t.name}
              note={`Asked for by LLM call ${c.from}. EasyDigest runs it and sends the output with the next LLM call.`}
              stats={secs(t.ms)}
            >
              <JsonFold stage="Input" text={props.toolInput(t)} value={t.args} copy={props.copy} />
              <JsonFold stage="Output" text={`${t.result.ok ? '✓' : '✗'} ${props.toolOutput(t)}`} value={t.result} copy={props.copy} />
            </StepCard>
          );
        })}
        {props.running && (
          <li class="ed-tl is-wait">
            <span class="ed-tl-dot">
              <span class="ed-spinner" />
            </span>
            <p class="ed-inspector-wait">Working…</p>
          </li>
        )}
      </ol>
    </div>
  );
}

const messageCount = (m: ModelStep) => readRequest(m.exchange.request ?? {}).count;

/** Messages sent by the last model call among these steps; 0 if there was none. */
export function lastMessageCount(steps: AskStep[]): number {
  const last = steps.findLast((s) => s.type === 'model');
  return last ? messageCount(last) : 0;
}
