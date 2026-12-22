// "Behind the scenes": every model call of an Ask answer as a timeline of
// request → response → tool runs, readable first, with the exact JSON one click away.

import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { readRequest, readResponse, type Entry, type EntryKind } from '../shared/exchange';
import type { AskStep } from '../shared/types';

type ModelStep = Extract<AskStep, { type: 'model' }>;
type ToolStep = Extract<AskStep, { type: 'tool' }>;

interface Call {
  model: ModelStep;
  tools: ToolStep[];
}

/** Each model call with the tools it led to. */
export function groupCalls(steps: AskStep[]): Call[] {
  const calls: Call[] = [];
  for (const s of steps) {
    if (s.type === 'model') calls.push({ model: s, tools: [] });
    else if (s.type === 'tool') calls[calls.length - 1]?.tools.push(s);
  }
  return calls;
}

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
      {step.calls.some((c) => c.name !== 'give_answer') ? 'Wants to run ' : 'Ready to answer: '}
      {step.calls.map((c, i) => (
        <span key={c.id}>
          {i > 0 && ', '}
          <code>{c.name}</code>
        </span>
      ))}
    </>
  );
}

// ---------- One model call ----------

function CallCard(props: { call: Call; n: number; before: number; copy: (text: string) => void; toolLine: (t: ToolStep) => string }) {
  const { model, tools } = props.call;
  const req = readRequest(model.exchange.request ?? {});
  const fresh = req.count - props.before;
  return (
    <section class="ed-call" data-testid="llm-call">
      <header class="ed-call-head">
        <span class="ed-call-n">{props.n}</span>
        <b>LLM call {props.n}</b>
        <span class="ed-call-stats">
          {plural(model.usage.input, 'token')} in · {model.usage.output.toLocaleString()} out · {secs(model.ms)}
        </span>
      </header>

      <Fold
        class="is-request"
        testId="call-request"
        summary={
          <>
            <span class="ed-stage">Request</span>
            <span class="ed-fold-text">
              System prompt + {plural(req.tools.length, 'tool')} + {plural(req.count, 'message')}
              {props.before > 0 && fresh > 0 && <span class="ed-new">{fresh} new</span>}
            </span>
          </>
        }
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
              {props.before > 0 && <span> · everything is sent again, plus what is marked new</span>}
            </h5>
            {req.entries.map((e, i) => (
              <EntryRow key={i} entry={e} isNew={props.before > 0 && e.index >= props.before} />
            ))}
          </ReadableOrRaw>
        )}
      </Fold>

      <Fold
        class="is-response"
        testId="call-response"
        summary={
          <>
            <span class="ed-stage">Response</span>
            <span class="ed-fold-text">{decision(model)}</span>
          </>
        }
      >
        {() => (
          <ReadableOrRaw raw={model.exchange.response} copy={props.copy}>
            {model.error ? <Body value={model.exchange.response ?? model.error} /> : readResponse(model.exchange.response).map((e, i) => <EntryRow key={i} entry={e} />)}
          </ReadableOrRaw>
        )}
      </Fold>

      {tools.map((t) => (
        <Fold
          key={t.id}
          class={`is-tool${t.result.ok ? '' : ' is-error'}`}
          testId="call-tool"
          summary={
            <>
              <span class="ed-stage">Tool run</span>
              <span class="ed-fold-text">
                <code>{t.name}</code> {t.result.ok ? '✓' : '✗'} {props.toolLine(t)} · {secs(t.ms)}
              </span>
            </>
          }
        >
          {() => (
            <>
              <h5>Input: arguments from the model</h5>
              <Json value={t.args} />
              <h5>Output: sent back to the model in the next request</h5>
              <Json value={t.result} />
            </>
          )}
        </Fold>
      ))}
    </section>
  );
}

export function Inspector(props: {
  steps: AskStep[];
  /** Messages already sent by the last call of the previous question in this chat. */
  before: number;
  running: boolean;
  copy: (text: string) => void;
  toolLine: (t: ToolStep) => string;
}) {
  const calls = groupCalls(props.steps);
  const sum = (f: (m: ModelStep) => number) => calls.reduce((n, c) => n + f(c.model), 0);
  let before = props.before;
  return (
    <div class="ed-inspector" data-testid="inspector">
      <p class="ed-inspector-sum" data-testid="inspector-sum">
        <b>{plural(calls.length, 'LLM call')}</b> · <b>{plural(sum((m) => m.calls.length), 'tool call')}</b> ·{' '}
        {sum((m) => m.usage.input).toLocaleString()} tokens in · {sum((m) => m.usage.output).toLocaleString()} out
      </p>
      {calls.map((c, i) => {
        const sentBefore = before;
        before = messageCount(c.model);
        return <CallCard key={i} call={c} n={i + 1} before={sentBefore} copy={props.copy} toolLine={props.toolLine} />;
      })}
      {props.running && (
        <p class="ed-inspector-wait">
          <span class="ed-spinner" /> Working…
        </p>
      )}
    </div>
  );
}

const messageCount = (m: ModelStep) => readRequest(m.exchange.request ?? {}).count;

/** Messages sent by the last model call among these steps; 0 if there was none. */
export function lastMessageCount(steps: AskStep[]): number {
  const last = groupCalls(steps).pop();
  return last ? messageCount(last.model) : 0;
}
