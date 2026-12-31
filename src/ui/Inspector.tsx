// "Behind the scenes": everything that led to an Ask answer, as one timeline from the first
// LLM call to the final answer. LLM calls (request, response) and tool calls (input, output)
// are separate cards; readable first, with the exact JSON one click away.

import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { keptBefore, readRequest, readResponse, type Entry, type EntryKind } from '../shared/exchange';
import { isClaude, type AskStep } from '../shared/types';
import { Json } from './Json';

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
      {raw ? <Json value={props.raw} controls /> : props.children}
    </>
  );
}

function EntryRow({ entry }: { entry: Entry }) {
  return (
    <div class={`ed-entry is-${entry.kind}`} data-testid="entry">
      <div class="ed-entry-head">
        <span class="ed-entry-kind">{KIND_LABELS[entry.kind]}</span>
        {entry.name && <code>{entry.name}</code>}
      </div>
      <Body value={entry.body} />
    </div>
  );
}

/** One line saying what the model decided to do. */
function decision(step: ModelStep): ComponentChildren {
  if (step.error) return <span class="ed-bad">Failed: {step.error}</span>;
  if (!step.calls.length) return 'Replied with text';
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

const onWeb = (t: ToolStep) => t.name === 'web_search' || t.name === 'read_url';
const inLibrary = (t: ToolStep) => /^(list_debates|(?:get|save|update|delete|show)_debate)$/.test(t.name);

/** Who ran a tool, and on whose word. */
function ranBy(t: ToolStep): string {
  if (t.approved === false) return 'You declined it, so it did not run.';
  const by = t.via === 'mcp' ? 'The MCP server ran it (tools/call)' : onWeb(t) ? 'The extension ran it with the Exa search service' : inLibrary(t) ? 'The extension ran it in the local Debate library' : 'The extension ran it on this page';
  return `${by}${t.approved ? ' after you approved it' : ''}.`;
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

/** `kept`: messages the provider already had. `first`: the first call of the chat. */
function LlmCard(props: { step: number; n: number; model: ModelStep; kept: Entry[]; first: boolean; intro?: string; copy: (text: string) => void }) {
  const { model, kept } = props;
  const req = readRequest(model.exchange.request ?? {});
  const provider = isClaude(String(req.settings.model ?? '')) ? 'Anthropic' : 'OpenAI';
  const sent = [req.system && 'System prompt', req.tools.length && plural(req.tools.length, 'tool'), plural(req.count, req.continues ? 'new message' : 'message')].filter(Boolean).join(' + ');
  return (
    <StepCard
      step={props.step}
      kind="llm"
      testId="llm-call"
      label={`LLM call ${props.n}`}
      note={
        req.continues
          ? `Only what is new is sent. ${provider} kept the conversation so far, and the model reads all of it.`
          : props.first
            ? (props.intro ?? 'Your question goes to the model.')
            : 'The whole conversation is sent.'
      }
      stats={`${plural(model.usage.input, 'token')} in · ${model.usage.output.toLocaleString()} out · ${secs(model.ms)}`}
    >
      <Fold
        testId="call-request"
        summary={row(
          'Request',
          <>
            {sent}
            {req.continues && <span class="ed-kept">{kept.length ? `${kept.length} earlier kept` : 'earlier ones kept'} by {provider}</span>}
          </>,
        )}
      >
        {() => (
          <ReadableOrRaw raw={model.exchange.request} copy={props.copy}>
            <p class="ed-endpoint">
              <code>{model.exchange.endpoint}</code>
            </p>
            <Fold summary={<span class="ed-fold-text">Settings: {String(req.settings.model ?? '')}</span>}>{() => <Json value={req.settings} />}</Fold>
            {req.system && <Fold summary={<span class="ed-fold-text">System prompt</span>}>{() => <Body value={req.system} />}</Fold>}
            {req.tools.length > 0 && (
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
            )}
            {kept.length > 0 && (
              <Fold testId="kept" class="is-kept" summary={<span class="ed-fold-text">{plural(kept.length, 'earlier message')}, kept by {provider}: not sent again</span>}>
                {() => kept.map((e, i) => <EntryRow key={i} entry={e} />)}
              </Fold>
            )}
            <h5>{req.continues ? 'New in this request' : 'Conversation'}</h5>
            {req.entries.map((e, i) => (
              <EntryRow key={i} entry={e} />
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
  /** The steps of the earlier questions in this chat. */
  earlier: AskStep[];
  running: boolean;
  copy: (text: string) => void;
  /** One line about a tool call's arguments, and about its result. */
  toolInput: (t: ToolStep) => string;
  toolOutput: (t: ToolStep) => string;
  answerTitle?: string;
  /** What the first call is for, if not a question. */
  intro?: string;
  onShowAnswer: () => void;
}) {
  const cards = timeline(props.steps);
  const models = cards.flatMap((c) => (c.kind === 'llm' ? [c.step] : []));
  const tools = cards.filter((c) => c.kind === 'tool' && !isFinal(c));
  const onServer = tools.filter((c) => c.kind === 'tool' && c.step.via === 'mcp').length;
  const problem = props.steps.find((s) => s.type === 'server')?.problem;
  const sum = (f: (m: ModelStep) => number) => models.reduce((n, m) => n + f(m), 0);
  const past = props.earlier.flatMap((s) => (s.type === 'model' ? [s.exchange] : []));
  const kept = keptBefore([...past, ...models.map((m) => m.exchange)]).slice(past.length);
  return (
    <div class="ed-inspector" data-testid="inspector">
      <p class="ed-inspector-sum" data-testid="inspector-sum">
        <b>{plural(models.length, 'LLM call')}</b> · <b>{plural(tools.length, 'tool call')}</b>
        {onServer > 0 && ` (${onServer} on the MCP server)`}
        {cards.some(isFinal) && ' · final answer'} · {sum((m) => m.usage.input).toLocaleString()} tokens in ({sum((m) => m.usage.cached).toLocaleString()} from cache) · {sum((m) => m.usage.output).toLocaleString()} out
      </p>
      {problem && (
        <p class="ed-inspector-sum" data-testid="server-problem">
          {problem}
        </p>
      )}
      <ol class="ed-timeline">
        {cards.map((c, i) => {
          if (c.kind === 'llm') {
            return <LlmCard key={i} step={i + 1} n={c.n} model={c.step} kept={kept[c.n - 1]} first={!past.length && c.n === 1} intro={props.intro} copy={props.copy} />;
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
              label={`${t.via === 'mcp' ? 'MCP server' : onWeb(t) ? 'Web tool' : inLibrary(t) ? 'Local library' : 'Page tool'}, call ${c.n}`}
              name={t.name}
              note={`Asked for by LLM call ${c.from}. ${ranBy(t)} The output goes to the model with the next LLM call.`}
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
