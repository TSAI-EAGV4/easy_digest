// The Ask tab: questions about the page, answered from the page and the web. Past questions from
// every page stay under "Previous chats".

import { useEffect, useRef, useState } from 'preact/hooks';
import { send } from '../shared/messages';
import { MODELS, type ChatInfo } from '../shared/types';
import { askQuestionKey } from '../shared/util';
import { ChatView, isElsewhere, type ChatProps } from './ChatView';
import { HistoryItem } from './HistoryItem';
import { IconClose } from './icons';

/** A question sent from the selection popover in the digest. */
export interface Incoming {
  id: number;
  question: string;
  selected: string;
}

const SUGGESTIONS = [
  'What is the main argument, in two sentences?',
  'Which claims here would be worth double-checking?',
  'Find newer sources on this topic.',
];

const SELECTION_SUGGESTIONS = ['Explain this simply.', 'Is this true? Check other sources.', 'Why does this matter here?'];

const when = (ms: number) => new Date(ms).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function Ask(
  props: ChatProps & {
    incoming: Incoming | null;
    /** The question from the popover was taken over. */
    onIncomingDone: () => void;
    /** Text selected on the page, waiting for a question ('' = none). */
    selection: string;
    /** The selection was asked about or removed. */
    onSelectionDone: () => void;
  },
) {
  const { chat, state, page } = props;
  const [draft, setDraft] = useState('');
  const [past, setPast] = useState<ChatInfo[]>([]);
  const [showPast, setShowPast] = useState(false);
  const lookingUp = useRef(false);
  const running = state.turns.some((t) => t.running);
  const elsewhere = isElsewhere(state.page, page);
  const history = past.filter((c) => !chat.isDiscarded(c.id));

  useEffect(() => {
    if (!props.visible) return;
    let current = true;
    send({ type: 'listChats', kind: 'ask' }).then((items) => {
      if (current) setPast(items);
    }, () => {});
    return () => { current = false; };
  }, [props.visible, state.id, state.turns.length, showPast]);

  useEffect(() => {
    if (props.historyRequest) setShowPast(true);
  }, [props.historyRequest]);

  // A question from the selection popover is sent at once.
  useEffect(() => {
    if (!props.incoming) return;
    if (!running) ask(props.incoming.question, props.incoming.selected);
    // An answer is still being written: keep the question in the text box (its quote is in `selection`).
    else setDraft(props.incoming.question);
    props.onIncomingDone();
  }, [props.incoming?.id]);

  async function ask(question: string, selected = '') {
    const q = question.trim();
    if (!q || !page || chat.running || lookingUp.current) return;
    // A chat from another page is only for reading: this page gets its own.
    if (elsewhere) chat.reset();
    setDraft('');
    setShowPast(false);

    const current = chat.state;
    const last = current.turns.at(-1);
    if (last?.answer && askQuestionKey(last.question) === askQuestionKey(q) && last.selected === selected) {
      void send({ type: 'performanceView', feature: 'ask', model: current.model, level: null, reused: true }).catch(() => {});
      return;
    }
    // The same words can mean something different in the middle of a conversation.
    if (!current.turns.length) {
      lookingUp.current = true;
      try {
        const saved = await send({ type: 'findAskChat', url: page.url, question: q, selected }).catch(() => null);
        if (chat.state.id !== current.id) return;
        if (saved && await chat.open(saved.id, current.id)) {
          void send({ type: 'performanceView', feature: 'ask', model: chat.state.model, level: null, reused: true }).catch(() => {});
          return;
        }
      } finally {
        lookingUp.current = false;
      }
    }
    if (chat.state.id === current.id) chat.ask(q, selected, page, props.links());
  }

  /** Sends a question about the waiting selection, if there is one. */
  function submit(question: string) {
    ask(question, props.selection);
    props.onSelectionDone();
  }

  async function open(id: string) {
    setShowPast(false);
    if (!(await chat.open(id))) setPast((items) => items.filter((item) => item.id !== id));
  }

  async function remove(id: string): Promise<boolean> {
    const result = await send({ type: 'deleteAskChat', id });
    if (!result.ok) return false;
    chat.discard(id);
    setPast((items) => items.filter((item) => item.id !== id));
    return true;
  }

  function newChat() {
    setShowPast(false);
    chat.reset();
  }

  return (
    <ChatView
      {...props}
      label="Answer"
      draft={draft}
      setDraft={setDraft}
      placeholder={props.selection ? 'Ask about the selected text…' : 'Ask anything about this page…'}
      submitLabel="Ask"
      onSubmit={submit}
      onAsk={elsewhere ? undefined : ask}
      actions={
        <>
          <button class="ed-btn is-small" data-testid="ask-previous" aria-expanded={showPast} onClick={() => setShowPast(!showPast)}>
            Previous Chats{history.length > 0 && ` (${history.length})`}
          </button>
          <button class="ed-btn is-small" data-testid="ask-new" disabled={!state.turns.length} onClick={newChat}>
            New chat
          </button>
          {showPast && (
            <ul class="ed-older ed-saved-list" aria-label="Previous chats on all pages">
              {!history.length && <li class="ed-older-meta">No previous chats yet.</li>}
              {history.map((c) => {
                const live = c.id === state.id ? state : chat.others.find((item) => item.id === c.id);
                return (
                  <HistoryItem
                    key={c.id}
                    title={c.question}
                    meta={`${isElsewhere(c.page, page) ? c.page.title : 'This page'} · ${c.turns} question${c.turns > 1 ? 's' : ''} · ${MODELS.find((m) => m.id === c.model)?.label ?? c.model} · ${when(c.usedAt)}`}
                    testId="previous-chat"
                    deleteTestId="delete-previous-chat"
                    onOpen={() => void open(c.id)}
                    onDelete={live?.turns.some((turn) => turn.running) ? undefined : () => remove(c.id)}
                  />
                );
              })}
            </ul>
          )}
        </>
      }
      home={
        props.selection ? (
          <div class="ed-ask-empty">
            <h3>Ask about your selection</h3>
            <p>Type a question below. The agent gets the text you selected and can search the rest of the page and the web.</p>
          </div>
        ) : (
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
        )
      }
      note={
        elsewhere && (
          <p class="ed-elsewhere" data-testid="elsewhere">
            You asked this on another page:{' '}
            <a href={state.page!.url} target="_blank" rel="noopener noreferrer">
              {state.page!.title}
            </a>
          </p>
        )
      }
      closed={
        elsewhere && !props.selection ? (
          <div class="ed-ask-input is-closed">
            <span>To go on with this chat, open its page. You can also ask something new here.</span>
            <button class="ed-btn is-primary" data-testid="ask-here" onClick={newChat}>
              Ask about this page
            </button>
          </div>
        ) : undefined
      }
      about={props.selection}
      above={
        props.selection ? (
          <div class="ed-selection" data-testid="ask-selection">
            <div class="ed-selection-quote">
              <blockquote title={props.selection}>{props.selection}</blockquote>
              <button class="ed-icon-btn" data-testid="ask-selection-remove" aria-label="Remove selected text" title="Remove" onClick={props.onSelectionDone}>
                <IconClose />
              </button>
            </div>
            <div class="ed-selection-ideas">
              {SELECTION_SUGGESTIONS.map((q) => (
                <button key={q} class="ed-chip is-ask" disabled={!page || running} onClick={() => submit(q)}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : undefined
      }
    />
  );
}
