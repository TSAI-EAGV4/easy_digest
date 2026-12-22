// The provider-neutral shapes of the model harness. Every caller (the digest calls
// and the Ask agent) speaks this format; each provider file (openai.ts, anthropic.ts)
// only translates it to and from its own API.

import type { Exchange } from '../../shared/exchange';
import type { Effort } from '../../shared/types';

/** 'none' = no reasoning at all; used for the fast first view. */
export type CallEffort = Effort | 'none';

/** A tool the model may call: name, what it does, and the JSON schema of its arguments. */
export interface ToolSpec {
  name: string;
  description: string;
  schema: object;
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
  | { role: 'user'; content: string }
  | {
      role: 'assistant';
      text: string;
      calls: ToolCall[];
      /**
       * The provider's own copy of this turn (OpenAI output items or Claude content
       * blocks), replayed as-is on the next request so hidden reasoning and signed
       * blocks survive. Only used by the provider that wrote it.
       */
      native?: { provider: Provider; items: unknown[] };
    }
  | { role: 'tool'; results: ToolResult[] };

export type Provider = 'openai' | 'anthropic';

/** Token usage of one or more requests. */
export interface Usage {
  input: number;
  cached: number;
  output: number;
}

/** What a request may include; options the model rejects are switched off and the request is retried. */
export interface Options {
  effort: CallEffort | null;
  verbosity: 'low' | 'medium' | 'high' | null;
  priority: boolean;
}

export interface TurnRequest {
  apiKey: string;
  model: string;
  system: string;
  messages: Msg[];
  /** Tools the model may call this turn. */
  tools?: ToolSpec[];
  /** Ask for a JSON reply that follows this schema (used when there are no tools). */
  format?: { name: string; schema: object };
  opt: Options;
  signal: AbortSignal;
  /** Called with all text of this turn received so far, as the model writes it. */
  onText?: (soFar: string) => void;
  /** When passed, filled in with the exact request body and the raw reply. */
  trace?: Exchange;
}

export type TurnResult =
  | { kind: 'done'; message: Extract<Msg, { role: 'assistant' }>; usage: Usage }
  | { kind: 'incomplete' }
  | { kind: 'refused' }
  | { kind: 'http'; status: number; code: string; message: string }
  | { kind: 'timeout' }
  | { kind: 'network' };

export const noUsage = (): Usage => ({ input: 0, cached: 0, output: 0 });

export function addUsage(into: Usage, u: Usage) {
  into.input += u.input;
  into.cached += u.cached;
  into.output += u.output;
}
