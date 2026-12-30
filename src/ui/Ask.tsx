// The Ask tab: a chat with the research agent about the page. Each answer shows the
// agent's reasoning chain (every model step, tool call and tool result) above it.

import { useEffect, useRef, useState } from 'preact/hooks';
import { ASK_EFFORTS, MODELS, type AskAnswer, type AskStep, type PageInput, type PageLink } from '../shared/types';
import { Approval, pendingApproval } from './Approval';
import type { AskState, Chat, Turn } from './chat';
import { IconClose } from './icons';
import { Inspector } from './Inspector';

/** A question sent from the selection popover in the digest. */
export interface Incoming {
  id: number;
  question: string;
  selected: string;
}

const TOOL_LABELS: Record<string, string> = {
  read_page: 'Read the page',
  search_page: 'Searched the page',
  list_page_links: 'Listed page links',
  web_search: 'Searched the web',
  read_url: 'Read a web page',
  save_debate: 'Saved the debate',
  list_debates: 'Looked in the library',
  get_debate: 'Read a saved debate',
  update_debate: 'Changed the debate',
  delete_debate: 'Deleted the debate',
  show_debate: 'Opened the debate',
  give_answer: 'Wrote the answer',
};

const SUGGESTIONS = [
  'What is the main argument, in two sentences?',
  'Which claims here would be worth double-checking?',
  'Find newer sources on this topic.',
];

/** The debate button's prompt: it uses the web, the library file and the Prefab screen. */
const debatePrompt = (n: number) =>
  `Find ${n} other sources on this topic, including ones that disagree with this page. Save the debate to my library and show it to me.`;

const SELECTION_SUGGESTIONS = ['Explain this simply.', 'Is this true? Check other sources.', 'Why does this matter here?'];

/** What a tool call was about, in a few words. */
function argSummary(name: string, args: any): string {
  if (!args || typeof args !== 'object') return '';
  if (name === 'give_answer') return args.title ?? '';
  if (name === 'read_page') return '';
  if (name === 'save_debate') return args.question ?? '';
  if (name === 'show_debate') return args.debate_id ?? 'all debates';
  if (name === 'list_debates') return args.query || (args.page_url ? 'this page' : 'all debates');
  const v = args.query ?? args.url ?? args.quote ?? args.filter ?? args.debate_id;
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
  if (step.name === 'read_page') return `${(d.text?.length ?? 0).toLocaleString()} characters`;
  if (step.name === 'save_debate') return `${d.saved?.id}, ${d.saved?.sources?.length} source(s)`;
  if (step.name === 'update_debate') return `${d.updated?.id}, now ${d.updated?.sources?.length} source(s)`;
  if (step.name === 'list_debates') return `${d.total} debate(s)`;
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

function Steps({ turn }: { turn: Turn }) {
  const tools = turn.steps.filter((s) => s.type === 'tool') as Array<Extract<AskStep, { type: 'tool' }>>;
  const models = turn.steps.filter((s) => s.type === 'model') as Array<Extract<AskStep, { type: 'model' }>>;
  const last = turn.steps[turn.steps.length - 1]?.type;
  const thinking = turn.running && last !== 'model' && !pendingApproval(turn.steps);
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
          if (s.type === 'server' && s.problem) {
            return (
              <li key={i} class="ed-step is-note" data-testid="server-problem">
                <span class="ed-step-dot" />
                <span>{s.problem}</span>
              </li>
            );
          }
          if (s.type !== 'tool') return null;
          return (
            <li key={i} class={`ed-step${s.result.ok ? '' : ' is-error'}`} data-testid="ask-step" data-tool={s.name}>
              <details>
                <summary>
                  <span class="ed-step-dot" />
                  <span class="ed-step-name">{s.result.ok ? (TOOL_LABELS[s.name] ?? s.name) : s.approved === false ? `Declined: ${s.name}` : s.via === 'mcp' ? `Failed: ${s.name}` : (TOOL_LABELS[s.name] ?? s.name)}</span>
                  <code class="ed-step-arg">{argSummary(s.name, s.args)}</code>
                  <span class="ed-step-result">{resultSummary(s)}</span>
                </summary>
                <div class="ed-step-io">
                  <div>
                    <b>{s.name}</b> arguments ({s.via === 'mcp' ? 'run by the MCP server' : 'run by the extension'}
                    {s.approved === true && ', approved by you'})
                  </div>
                  <pre>{JSON.stringify(s.args, null, 2)}</pre>
                  <div>Result ({s.ms} ms)</div>
                  <pre>{JSON.stringify(s.result, null, 2)}</pre>
                </div>
              </details>
              {s.open && (
                <a class="ed-chip ed-step-open" href={s.open} target="_blank" rel="noopener" data-testid="open-debate">
                  Open the debate
                </a>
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

/** One click to see what other sources say. */
function DebateStarter({ disabled, onStart }: { disabled: boolean; onStart: (question: string) => void }) {
  const [count, setCount] = useState(3);
  return (
    <div class="ed-debate" data-testid="debate-starter">
      <h3>See the other side</h3>
      <p>Find other sources on this topic and compare their arguments with this page.</p>
      <div class="ed-debate-row">
        <div class="ed-segment" role="group" aria-label="Number of sources">
          {[3, 5].map((n) => (
            <button key={n} aria-pressed={count === n} data-testid={`debate-${n}`} onClick={() => setCount(n)}>
              Top {n}
            </button>
          ))}
        </div>
        <button class="ed-btn is-primary" data-testid="debate-start" disabled={disabled} onClick={() => onStart(debatePrompt(count))}>
          Show me the debate
        </button>
      </div>
    </div>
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
  chat: Chat;
  page: PageInput | null;
  links: () => PageLink[];
  state: AskState;
  incoming: Incoming | null;
  /** Text selected on the page, waiting for a question ('' = none). */
  selection: string;
  /** The selection was asked about or removed. */
  onSelectionDone: () => void;
  visible: boolean;
  onModelChange: (model: string) => void;
  copy: (text: string) => void;
}) {
  const { state } = props;
  const [draft, setDraft] = useState('');
  /** "Behind the scenes": show the model calls instead of the answers. */
  const [behind, setBehind] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const running = state.turns.some((t) => t.running);
  const effortAt = ASK_EFFORTS.findIndex((e) => e.id === state.effort);
  const { older } = props.chat;
  const [showOlder, setShowOlder] = useState(false);

  // A question from the selection popover is sent at once.
  useEffect(() => {
    if (!props.incoming) return;
    if (!running) ask(props.incoming.question, props.incoming.selected);
    // An answer is still being written: keep the question in the text box (its quote is in `selection`).
    else setDraft(props.incoming.question);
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

  // Follow new steps and answers, unless the user has scrolled up to read.
  const following = useRef(true);
  useEffect(() => {
    if (following.current && props.visible) listRef.current?.lastElementChild?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [state.turns, props.visible]);

  // Switching view starts at the top of the latest question.
  useEffect(() => {
    listRef.current?.lastElementChild?.scrollIntoView({ block: 'start' });
  }, [behind]);

  function ask(question: string, sel = '') {
    const q = question.trim();
    if (!q || !props.page || running) return;
    setDraft('');
    following.current = true;
    props.chat.ask(q, sel, props.page, props.links());
  }

  function openChat(startedAt: number) {
    setShowOlder(false);
    following.current = true;
    props.chat.open(startedAt);
    inputRef.current?.focus();
  }

  function newChat() {
    setShowOlder(false);
    props.chat.reset();
    inputRef.current?.focus();
  }

  function downloadLog() {
    const log = {
      app: 'EasyDigest Ask',
      saved: new Date().toISOString(),
      model: state.model,
      reasoning: state.effort,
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
        <label class="ed-effort" title="How long the model thinks before each step. Higher is more thorough, slower and costs more.">
          <span>
            Reasoning <b data-testid="ask-effort-label">{ASK_EFFORTS[effortAt].label}</b>
          </span>
          <input
            type="range"
            min={0}
            max={ASK_EFFORTS.length - 1}
            step={1}
            value={effortAt}
            aria-label="Reasoning"
            aria-valuetext={ASK_EFFORTS[effortAt].label}
            data-testid="ask-effort"
            onInput={(e) => props.chat.setEffort(ASK_EFFORTS[Number((e.target as HTMLInputElement).value)].id)}
          />
        </label>
        <span class="ed-spacer" />
        <button
          class="ed-btn is-small"
          data-testid="ask-previous"
          aria-expanded={showOlder}
          disabled={!older.length}
          onClick={() => setShowOlder(!showOlder)}
        >
          Previous chats{older.length > 0 && ` (${older.length})`}
        </button>
        <button class="ed-btn is-small" data-testid="ask-download" disabled={!state.turns.length} onClick={downloadLog}>
          Download log
        </button>
        <button class="ed-btn is-small" data-testid="ask-new" disabled={!state.turns.length} onClick={newChat}>
          New chat
        </button>
      </div>
      {showOlder && older.length > 0 && (
        <ul class="ed-older" aria-label="Previous chats on this page">
          {older.map((c) => (
            <li key={c.startedAt}>
              <button data-testid="previous-chat" onClick={() => openChat(c.startedAt)}>
                <span class="ed-older-title">{c.turns[0].question}</span>
                <span class="ed-older-meta">
                  {c.turns.length} question{c.turns.length > 1 ? 's' : ''} · {MODELS.find((m) => m.id === c.model)?.label ?? c.model} ·{' '}
                  {new Date(c.startedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div class="ed-ask-view">
        <div class="ed-tabs" role="tablist" aria-label="What to show">
          <button role="tab" data-testid="view-answer" aria-selected={!behind} onClick={() => setBehind(false)}>
            Answer
          </button>
          <button role="tab" data-testid="view-behind" aria-selected={behind} onClick={() => setBehind(true)}>
            Behind the scenes
          </button>
        </div>
        {behind && <span class="ed-ask-hint">Every request, response and tool run</span>}
        <span class="ed-spacer" />
        {!behind && state.turns.length > 0 && (
          <button class="ed-btn is-small" data-testid="debate-again" title={debatePrompt(3)} disabled={running || !props.page} onClick={() => ask(debatePrompt(3))}>
            Debate
          </button>
        )}
      </div>

      <div
        class="ed-ask-list"
        ref={listRef}
        onWheel={(e) => {
          const el = listRef.current!;
          following.current = e.deltaY > 0 && el.scrollTop + el.clientHeight + e.deltaY >= el.scrollHeight - 40;
        }}
      >
        {!state.turns.length && props.selection && (
          <div class="ed-ask-empty">
            <h3>Ask about your selection</h3>
            <p>Type a question below. The agent gets the text you selected and can search the rest of the page and the web.</p>
          </div>
        )}
        {!state.turns.length && !props.selection && (
          <div class="ed-ask-empty">
            <DebateStarter disabled={!props.page} onStart={ask} />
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
        {state.turns.map((t, i) => {
          const waiting = t.running && pendingApproval(t.steps);
          return (
          <div class="ed-turn" key={i} data-testid="ask-turn">
            <div class="ed-question">
              {t.selected && <blockquote>{t.selected}</blockquote>}
              {t.question}
            </div>
            {behind ? (
              <Inspector
                steps={t.steps}
                earlier={state.turns.slice(0, i).flatMap((x) => x.steps)}
                running={t.running}
                copy={props.copy}
                toolInput={(t) => argSummary(t.name, t.args)}
                toolOutput={resultSummary}
                answerTitle={t.answer?.title}
                onShowAnswer={() => setBehind(false)}
              />
            ) : (
              (t.steps.length > 0 || t.running) && <Steps turn={t} />
            )}
            {waiting && <Approval key={waiting.id} step={waiting} onDecide={(ok) => props.chat.decide(waiting.id, ok)} />}
            {t.answer && !behind && <Answer answer={t.answer} onAsk={(q) => ask(q)} />}
            {t.error && (
              <div class="ed-ask-error" role="alert" data-testid="ask-error">
                {t.error.message}
              </div>
            )}
          </div>
          );
        })}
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
        {running ? (
          <button key="stop" class="ed-btn" data-testid="ask-stop" type="button" onClick={() => props.chat.cancel()}>
            Stop
          </button>
        ) : (
          <button key="ask" class="ed-btn is-primary" data-testid="ask-send" type="submit" disabled={!draft.trim() || !props.page}>
            Ask
          </button>
        )}
      </form>
    </div>
  );
}
