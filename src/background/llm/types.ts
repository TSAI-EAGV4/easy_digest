// The provider-neutral shapes of the model harness. Every caller (the digest calls
// and the Ask agent) speaks this format; each provider file (openai.ts, anthropic.ts)
// only translates it to and from its own API.

import type { Exchange } from '../../shared/exchange';
import type { ReviewerConnection } from '../reviewer';
import type { AskEffort, Effort } from '../../shared/types';

/** 'none' = no reasoning at all; used for the fast first view. */
export type CallEffort = Effort | AskEffort | 'none';

/** A tool the model may call: name, what it does, and the JSON schema of its arguments. */
export interface ToolSpec {
  name: string;
  description: string;
  schema: object;
  /** The provider guarantees that calls fit the schema. Not possible with optional fields. Default true. */
  strict?: boolean;
}

export interface ToolCall {
  id: string;
  name: string;
  /** Parsed JSON arguments ({} if the model sent something that isn't JSON). */
  args: any;
}

export interface ToolResult {
  callId: string;
  name: string;
  /** JSON text sent back to the model. */
  output: string;
  isError: boolean;
}

export type Msg =
  /** `shared`: text before `content` that later requests repeat word for word, so it is worth caching. */
  | { role: 'user'; content: string; shared?: string }
  | {
      role: 'assistant';
      text: string;
      calls: ToolCall[];
      /**
       * The provider's own copy of this turn (OpenAI output items or Claude content
       * blocks), replayed as-is on the next request so hidden reasoning and signed
       * blocks survive. Only used by the provider that wrote it.
       */
      native?: { provider: Provider; items: unknown[]; /** The reply's id, to continue the conversation from. */ id?: string; effort?: CallEffort | null; tools?: string };
    }
  | { role: 'tool'; results: ToolResult[] };

export type Provider = 'openai' | 'anthropic';

/** Token usage of one or more requests. */
export interface Usage {
  /** All input tokens, including the two below. */
  input: number;
  /** Read from the prompt cache: billed at 10%. */
  cached: number;
  /** Written to the prompt cache: billed at 125%. */
  written: number;
  output: number;
}

/** What a request may include; options the model rejects are switched off and the request is retried. */
export interface Options {
  effort: CallEffort | null;
  verbosity: 'low' | 'medium' | 'high' | null;
  priority: boolean;
}

export interface ModelAccess {
  apiKey: string;
  reviewer?: ReviewerConnection;
}

export interface TurnRequest extends ModelAccess {
  model: string;
  system: string;
  messages: Msg[];
  /** Tools the model may call this turn. */
  tools?: ToolSpec[];
  /** Ask for a JSON reply that follows this schema (used when there are no tools). */
  format?: { name: string; schema: object };
  opt: Options;
  /**
   * Let the provider keep the conversation (OpenAI `previous_response_id`, Claude message
   * threads). 'continue' sends only what is new since the provider's last reply;
   * 'restart' sends everything again and starts a new kept conversation. Without it,
   * everything is sent and nothing is kept.
   */
  keep?: 'continue' | 'restart';
  signal: AbortSignal;
  /** The user stopped the question. */
  cancel?: AbortSignal;
  /** Called when the API starts to reply. */
  onStart?: () => void;
  /** Called with all text of this turn received so far, as the model writes it. */
  onText?: (soFar: string) => void;
  /** When passed, filled in with the exact request body and the raw reply. */
  trace?: Exchange;
}

export type TurnResult =
  | { kind: 'done'; message: Extract<Msg, { role: 'assistant' }>; usage: Usage }
  | { kind: 'incomplete' }
  | { kind: 'refused' }
  /** The provider can't continue the kept conversation: send it again in full. */
  | { kind: 'lost'; message: string }
  | { kind: 'http'; status: number; code: string; message: string }
  | { kind: 'timeout' }
  | { kind: 'network' };

export const noUsage = (): Usage => ({ input: 0, cached: 0, written: 0, output: 0 });

export function addUsage(into: Usage, u: Usage) {
  into.input += u.input;
  into.cached += u.cached;
  into.written += u.written;
  into.output += u.output;
}

/** Which tools a request offers, in short. */
export const toolNames = (tools: ToolSpec[] = []) => tools.map((t) => t.name).join(' ');

/** With `keep: 'continue'`: the reply to continue from, and the messages the provider hasn't seen. */
export function unsent(req: Pick<TurnRequest, 'keep' | 'messages' | 'opt' | 'tools'>, provider: Provider): { previousId?: string; messages: Msg[] } {
  const { keep, messages } = req;
  const at = messages.findLastIndex((m) => m.role === 'assistant');
  const last = messages[at];
  if (keep !== 'continue' || last?.role !== 'assistant' || last.native?.provider !== provider || !last.native.id) return { messages };
  // A Claude thread can't change its effort or its tools: a new one is started with everything.
  if (provider === 'anthropic' && (last.native.effort !== req.opt.effort || last.native.tools !== toolNames(req.tools))) return { messages };
  return { previousId: last.native.id, messages: messages.slice(at + 1) };
}
