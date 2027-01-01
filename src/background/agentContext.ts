import type { AskAnswer } from '../shared/types';
import type { Msg } from './llm/types';
import { clip } from './tools';

type UserMessage = Extract<Msg, { role: 'user' }>;
type Answer = Pick<AskAnswer, 'title' | 'sections' | 'sources'>;
type PriorTurn = { question: string; selected: string; messages: Msg[]; answer?: Answer };
export interface HistoryReference {
  question: string;
  selected_text?: string;
  answer_title?: string;
  answer_excerpts?: string[];
  sources?: Answer['sources'];
}

const RECENT_TURNS = 3;
const RECENT_CHARACTERS = 16_000;
const REFERENCE_TURNS = 3;
const REFERENCE_CHARACTERS = 4_500;

function readQuestion(message: UserMessage): { question: string; selected: string } | undefined {
  try {
    const data = JSON.parse(message.content);
    if (typeof data?.question === 'string') {
      return { question: data.question, selected: typeof data.selected_text === 'string' ? data.selected_text : '' };
    }
    if (typeof data?.note === 'string') return undefined;
  } catch {
    // Older chats may have held the question as plain text.
  }
  return { question: message.content, selected: '' };
}

function priorTurns(history: Msg[]): PriorTurn[] {
  const turns: PriorTurn[] = [];
  let turn: PriorTurn | undefined;
  for (const message of history) {
    const start = message.role === 'user' ? readQuestion(message) : undefined;
    if (start) {
      turn = { ...start, messages: [] };
      turns.push(turn);
    }
    if (!turn) continue;

    // A completed turn can be replayed from text and matched tool calls without its
    // provider-specific hidden state. New reasoning in the active turn stays intact.
    const replay = message.role === 'assistant'
      ? { role: message.role, text: message.text, calls: message.calls }
      : message;
    const previous = turn.messages.at(-1);
    if (message.role === 'tool' && previous?.role === 'assistant') {
      const accepted = previous.calls.find((call) => call.name === 'give_answer'
        && message.results.some((result) => result.callId === call.id && !result.isError));
      const answer = accepted?.args as Answer | undefined;
      if (answer && Array.isArray(answer.sections) && Array.isArray(answer.sources)) turn.answer = answer;
    }
    turn.messages.push(replay);
  }
  return turns;
}

/** Replay only complete tool groups. A partly missing legacy turn can still be quoted. */
function isPaired(turn: PriorTurn): boolean {
  return turn.messages.every((message, index, messages) => {
    if (message.role === 'tool') {
      const previous = messages[index - 1];
      return previous?.role === 'assistant' && previous.calls.length > 0;
    }
    if (message.role !== 'assistant' || !message.calls.length) return true;
    const results = messages[index + 1];
    return results?.role === 'tool' && results.results.length === message.calls.length
      && message.calls.every((call) => results.results.some((result) => result.callId === call.id));
  });
}

export function projectHistory(history: Msg[], query: string): { messages: Msg[]; references?: HistoryReference[] } {
  const turns = priorTurns(history);
  let first = turns.length;
  let remaining = RECENT_CHARACTERS;
  while (first && turns.length - first < RECENT_TURNS) {
    const turn = turns[first - 1];
    const size = JSON.stringify(turn.messages).length;
    if (size > remaining || !isPaired(turn)) break;
    remaining -= size;
    first--;
  }

  const terms = [...new Set(query.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [])];
  const score = (text: string) => {
    const lower = text.toLowerCase();
    return terms.filter((term) => lower.includes(term)).length;
  };
  const older = turns.slice(0, first).map((turn, index) => ({
    turn,
    index,
    score: 2 * score(turn.question) + score(turn.selected) + score(JSON.stringify(turn.answer ?? '')),
  }));
  // Keep the immediately preceding question even for a short follow-up like "why?".
  const last = older.pop();
  const ranked = older.sort((a, b) => b.score - a.score || b.index - a.index);
  const references = (last ? [last, ...ranked] : []).slice(0, REFERENCE_TURNS).map(({ turn }) => {
    const sections = (turn.answer?.sections ?? []).map(({ heading, body }) => `${heading}: ${body}`);
    sections.sort((a, b) => score(b) - score(a));
    return {
      question: clip(turn.question, 400),
      ...(turn.selected ? { selected_text: clip(turn.selected, 400) } : {}),
      ...(turn.answer?.title ? { answer_title: clip(turn.answer.title, 120) } : {}),
      ...(sections.length ? { answer_excerpts: sections.slice(0, 2).map((section) => clip(section, 400)) } : {}),
      ...(turn.answer?.sources.length ? { sources: turn.answer.sources.slice(0, 4) } : {}),
    };
  });
  // Keep the text first so long URLs never crowd out another excerpt. URLs are all or nothing.
  let referenceSize = 2;
  const withText = references.filter(({ sources: _, ...reference }) => {
    const size = JSON.stringify(reference).length + 1;
    if (referenceSize + size > REFERENCE_CHARACTERS) return false;
    referenceSize += size;
    return true;
  });
  const bounded = withText.map(({ sources, ...reference }) => {
    const keptSources = sources?.filter((source) => {
      const size = JSON.stringify(source).length + 16;
      if (referenceSize + size > REFERENCE_CHARACTERS) return false;
      referenceSize += size;
      return true;
    });
    return { ...reference, ...(keptSources?.length ? { sources: keptSources } : {}) };
  });
  return { messages: turns.slice(first).flatMap((turn) => turn.messages), references: bounded.length ? bounded : undefined };
}
