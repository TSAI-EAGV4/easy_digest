// The Ask tab: a chat with the research agent about the page. Each answer shows the
// agent's reasoning chain (every model step, tool call and tool result) above it.

import { useEffect, useRef, useState } from 'preact/hooks';
import type { Msg } from '../background/llm/types';
import { MODELS, type AppError, type AskAnswer, type AskStep, type PageInput, type PageLink } from '../shared/types';
import type { Api } from './api';
import { IconClose } from './icons';
import { Inspector, lastMessageCount } from './Inspector';

export interface Turn {
  question: string;
  selected: string;
  steps: AskStep[];
  answer?: AskAnswer;
  error?: AppError;
  running: boolean;
  /** Seconds the whole run took. */
  seconds?: number;
}

export interface AskState {
  model: string;
  turns: Turn[];
  history: Msg[];
}

/** A question sent from the selection popover in the digest. */
export interface Incoming {
  id: number;
  question: string;
  selected: string;
}

const TOOL_LABELS: Record<string, string> = {
  search_page: 'Searched the page',
  list_page_links: 'Listed page links',
  highlight_on_page: 'Highlighted on the page',
  web_search: 'Searched the web',
  read_url: 'Read a web page',
  give_answer: 'Wrote the answer',
};

const SUGGESTIONS = [
  'What is the main argument, in two sentences?',
  'Which claims here would be worth double-checking?',
  'Find newer sources on this topic.',
];

const SELECTION_SUGGESTIONS = ['Explain this simply.', 'Is this true? Check other sources.', 'Why does this matter here?'];

/** What a tool call was about, in a few words. */
function argSummary(name: string, args: any): string {
  if (!args || typeof args !== 'object') return '';
  if (name === 'give_answer') return args.title ?? '';
  const v = args.query ?? args.url ?? args.quote ?? args.filter;
  return typeof v === 'string' ? (v ? `"${v}"` : 'all links') : '';
}

/** A one-line summary of a tool result. */
function resultSummary(step: Extract<AskStep, { type: 'tool' }>): string {
  const r = step.result;
  if (!r.ok) return r.error;
  const d = r.data as any;
  if (step.name === 'search_page') return `${d.matches?.length ?? 0} passage(s) found`;
  if (step.name === 'list_page_links') return `${d.total} link(s)`;
  if (step.name === 'web_search') return `${d.results?.length ?? 0} result(s)`;
  if (step.name === 'read_url') return `${(d.text?.length ?? 0).toLocaleString()} characters from ${d.title || d.url}`;
  if (step.name === 'highlight_on_page') return 'Found and highlighted';
  if (step.name === 'give_answer') return 'Answer accepted';
  return 'Done';
}

/** Body text: paragraphs, "- " bullets and **bold**. */
function RichText({ text }: { text: string }) {
  const blocks: Array<{ list: boolean; lines: string[] }> = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const list = /^[-•*]\s+/.test(line);
    const clean = line.replace(/^[-•*]\s+/, '');
    const last = blocks[blocks.length - 1];
    if (last && last.list === list && list) last.lines.push(clean);
    else blocks.push({ list, lines: [clean] });
  }
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith('**') && part.endsWith('**') ? <b key={i}>{part.slice(2, -2)}</b> : part));
  return (
    <>
      {blocks.map((b, i) =>
        b.list ? (
          <ul key={i}>
            {b.lines.map((l, j) => (
              <li key={j}>{inline(l)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{inline(b.lines[0])}</p>
        ),
      )}
    </>
  );
}

function Steps({ turn, onShow }: { turn: Turn; onShow: (quote: string) => void }) {
  const tools = turn.steps.filter((s) => s.type === 'tool') as Array<Extract<AskStep, { type: 'tool' }>>;
  const models = turn.steps.filter((s) => s.type === 'model') as Array<Extract<AskStep, { type: 'model' }>>;
  const thinking = turn.running && turn.steps[turn.steps.length - 1]?.type !== 'model';
  return (
    <details class="ed-steps" open data-testid="ask-steps">
      <summary>
        {turn.running ? <span class="ed-spinner" /> : null}
        Reasoning · {models.length} model step{models.length === 1 ? '' : 's'}, {tools.length} tool call{tools.length === 1 ? '' : 's'}
        {turn.seconds !== undefined && ` · ${turn.seconds.toFixed(1)} s`}
      </summary>
      <ol>
        {turn.steps.map((s, i) => {
          if (s.type === 'model') {
            return s.text ? (
              <li key={i} class="ed-step is-note">
                <span class="ed-step-dot" />
                <span>{s.text}</span>
              </li>
            ) : null;
          }
          if (s.type !== 'tool') return null;
          return (
            <li key={i} class={`ed-step${s.result.ok ? '' : ' is-error'}`} data-testid="ask-step" data-tool={s.name}>
              <details>
                <summary>
                  <span class="ed-step-dot" />
                  <span class="ed-step-name">{TOOL_LABELS[s.name] ?? s.name}</span>
                  <code class="ed-step-arg">{argSummary(s.name, s.args)}</code>
                  <span class="ed-step-result">{resultSummary(s)}</span>
                </summary>
                <div class="ed-step-io">
                  <div>
                    <b>{s.name}</b> arguments
                  </div>
                  <pre>{JSON.stringify(s.args, null, 2)}</pre>
                  <div>Result ({s.ms} ms)</div>
                  <pre>{JSON.stringify(s.result, null, 2)}</pre>
                </div>
              </details>
              {s.name === 'highlight_on_page' && s.result.ok && (
                <button class="ed-link-btn" onClick={() => onShow((s.args as any).quote)}>
                  Show on page
                </button>
              )}
            </li>
          );
        })}
        {thinking && (
          <li class="ed-step is-note">
            <span class="ed-step-dot" />
            <span>Thinking…</span>
          </li>
        )}
      </ol>
    </details>
  );
}

function Answer({ answer, onAsk }: { answer: AskAnswer; onAsk: (q: string) => void }) {
  return (
    <div class="ed-answer" data-testid="ask-answer">
      <h3>{answer.title}</h3>
      {answer.sections.map((s, i) => (
        <section key={i}>
          <h4>{s.heading}</h4>
          <RichText text={s.body} />
        </section>
      ))}
      {(answer.sources.length > 0 || answer.from_page) && (
        <div class="ed-sources">
          <span class="ed-sources-label">Sources</span>
          {answer.from_page && <span class="ed-chip is-static">This page</span>}
          {answer.sources.map((s, i) => (
            <a key={i} class="ed-chip" href={s.url} target="_blank" rel="noopener noreferrer" title={s.url}>
              {s.title || new URL(s.url).hostname}
            </a>
          ))}
        </div>
      )}
      {answer.follow_ups.length > 0 && (
        <div class="ed-followups">
          {answer.follow_ups.map((q, i) => (
            <button key={i} class="ed-chip is-ask" onClick={() => onAsk(q)}>
              {q}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Ask(props: {
  api: Api;
  page: PageInput | null;
  links: () => PageLink[];
  state: AskState;
  setState: (fn: (s: AskState) => AskState) => void;
  incoming: Incoming | null;
  /** Text selected on the page, waiting for a question ('' = none). */
  selection: string;
  /** The selection was asked about or removed. */
  onSelectionDone: () => void;
  visible: boolean;
  /** Scroll the page behind the panel to a quote and highlight it (no peek). */
  highlight: (quote: string) => boolean;
  /** Show a highlighted quote: hide the panel and jump to it. */
  showOnPage: (quote: string) => void;
  onModelChange: (model: string) => void;
  copy: (text: string) => void;
}) {
  const { state, setState } = props;
  const [draft, setDraft] = useState('');
  /** "Behind the scenes": show the model calls instead of the answers. */
  const [behind, setBehind] = useState(false);
  const stop = useRef<() => void>(() => {});
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const running = state.turns.some((t) => t.running);

  useEffect(() => () => stop.current(), []);

  // A question from the selection popover is sent at once.
  useEffect(() => {
    if (props.incoming) ask(props.incoming.question, props.incoming.selected);
  }, [props.incoming?.id]);

  // Text from the page: ready to type as soon as the page has been read.
  useEffect(() => {
    if (props.selection && props.page && props.visible) inputRef.current?.focus();
  }, [props.selection, !!props.page, props.visible]);

  /** Sends a question about the waiting selection, if there is one. */
  function submit(question: string) {
    if (!question.trim() || !props.page || running) return;
    ask(question, props.selection);
    props.onSelectionDone();
  }

  useEffect(() => {
    listRef.current?.lastElementChild?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [state.turns]);

  // Switching view starts at the top of the latest question.
  useEffect(() => {
    listRef.current?.lastElementChild?.scrollIntoView({ block: 'start' });
  }, [behind]);

  const updateLast = (fn: (t: Turn) => Turn) =>
    setState((s) => ({ ...s, turns: s.turns.map((t, i) => (i === s.turns.length - 1 ? fn(t) : t)) }));

  function ask(question: string, sel = '') {
    const q = question.trim();
    if (!q || !props.page || running) return;
    setDraft('');
    const started = Date.now();
    const seconds = () => (Date.now() - started) / 1000;
    setState((s) => ({ ...s, turns: [...s.turns, { question: q, selected: sel, steps: [], running: true }] }));
    stop.current = props.api.ask(
      { question: q, selected: sel, page: props.page, links: props.links(), model: state.model, history: state.history },
      {
        onStep: (step) => step.type !== 'thinking' && updateLast((t) => ({ ...t, steps: [...t.steps, step] })),
        onHighlight: props.highlight,
        onAnswer: (answer, history) => {
          updateLast((t) => ({ ...t, answer, running: false, seconds: seconds() }));
          setState((s) => ({ ...s, history }));
        },
        onError: (error) => updateLast((t) => ({ ...t, error, running: false, seconds: seconds() })),
      },
    );
  }

  function newChat() {
    stop.current();
    setState((s) => ({ ...s, turns: [], history: [] }));
    inputRef.current?.focus();
  }

  function downloadLog() {
    const log = {
      app: 'EasyDigest Ask',
      saved: new Date().toISOString(),
      model: state.model,
      page: props.page ? { title: props.page.title, url: props.page.url, words: props.page.wordCount } : null,
      turns: state.turns.map(({ question, selected, steps, answer, error, seconds }) => ({ question, selected, seconds, steps, answer, error })),
      // The conversation in our own format; each step's `exchange` has the exact request and response.
      conversation: state.history.map((m) => (m.role === 'assistant' ? { role: m.role, text: m.text, calls: m.calls } : m)),
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(log, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `easydigest-ask-${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div class="ed-ask" data-testid="ask">
      <div class="ed-ask-bar">
        <select
          class="ed-select is-compact"
          data-testid="ask-model"
          aria-label="Model"
          value={state.model}
          disabled={running}
          onChange={(e) => props.onModelChange((e.target as HTMLSelectElement).value)}
        >
          {MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
        <span class="ed-spacer" />
        <button class="ed-btn is-small" data-testid="ask-download" disabled={!state.turns.length} onClick={downloadLog}>
          Download log
        </button>
        <button class="ed-btn is-small" data-testid="ask-new" disabled={!state.turns.length} onClick={newChat}>
          New chat
        </button>
      </div>
      <div class="ed-ask-view">
        <div class="ed-tabs" role="tablist" aria-label="What to show">
          <button role="tab" data-testid="view-answer" aria-selected={!behind} onClick={() => setBehind(false)}>
            Answer
          </button>
          <button role="tab" data-testid="view-behind" aria-selected={behind} onClick={() => setBehind(true)}>
            Behind the scenes
          </button>
        </div>
        <span class="ed-ask-effort">{behind ? 'Every request, response and tool run' : 'Medium reasoning'}</span>
      </div>

      <div class="ed-ask-list" ref={listRef}>
        {!state.turns.length && props.selection && (
          <div class="ed-ask-empty">
            <h3>Ask about your selection</h3>
            <p>Type a question below. The agent gets the text you selected and can search the rest of the page and the web.</p>
          </div>
        )}
        {!state.turns.length && !props.selection && (
          <div class="ed-ask-empty">
            <h3>Ask about this page</h3>
            <p>
              The agent searches the page, the web and the page's links, then answers with sources. Tip: select text in the
              digest to ask about it, or select text on the page and right-click.
            </p>
            {SUGGESTIONS.map((q) => (
              <button key={q} class="ed-chip is-ask" onClick={() => ask(q)}>
                {q}
              </button>
            ))}
          </div>
        )}
        {state.turns.map((t, i) => (
          <div class="ed-turn" key={i} data-testid="ask-turn">
            <div class="ed-question">
              {t.selected && <blockquote>{t.selected}</blockquote>}
              {t.question}
            </div>
            {behind ? (
              <Inspector
                steps={t.steps}
                before={i > 0 ? lastMessageCount(state.turns[i - 1].steps) : 0}
                running={t.running}
                copy={props.copy}
                toolLine={resultSummary}
              />
            ) : (
              (t.steps.length > 0 || t.running) && <Steps turn={t} onShow={props.showOnPage} />
            )}
            {t.answer && !behind && <Answer answer={t.answer} onAsk={(q) => ask(q)} />}
            {t.error && (
              <div class="ed-ask-error" role="alert" data-testid="ask-error">
                {t.error.message}
              </div>
            )}
          </div>
        ))}
      </div>

      {props.selection && (
        <div class="ed-selection" data-testid="ask-selection">
          <div class="ed-selection-quote">
            <blockquote title={props.selection}>{props.selection}</blockquote>
            <button class="ed-icon-btn" data-testid="ask-selection-remove" aria-label="Remove selected text" title="Remove" onClick={props.onSelectionDone}>
              <IconClose />
            </button>
          </div>
          <div class="ed-selection-ideas">
            {SELECTION_SUGGESTIONS.map((q) => (
              <button key={q} class="ed-chip is-ask" disabled={!props.page || running} onClick={() => submit(q)}>
                {q}
              </button>
            ))}
          </div>
        </div>
      )}
      <form
        class="ed-ask-input"
        onSubmit={(e) => {
          e.preventDefault();
          submit(draft);
        }}
      >
        <textarea
          ref={inputRef}
          class="ed-input"
          data-testid="ask-input"
          rows={2}
          placeholder={!props.page ? 'Reading the page…' : props.selection ? 'Ask about the selected text…' : 'Ask anything about this page…'}
          value={draft}
          disabled={!props.page}
          onInput={(e) => setDraft((e.target as HTMLTextAreaElement).value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
              e.preventDefault();
              submit(draft);
            }
          }}
        />
        <button class="ed-btn is-primary" data-testid="ask-send" type="submit" disabled={!draft.trim() || running || !props.page}>
          {running ? 'Working…' : 'Ask'}
        </button>
      </form>
    </div>
  );
}
