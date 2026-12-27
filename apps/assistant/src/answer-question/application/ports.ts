import type { Findable } from '@bpaz/content';
import type { AskRequest, Locale } from '@bpaz/contracts';

import type { Draft } from '../domain/draft.ts';

export interface Usage {
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export interface Written {
  readonly draft: Draft;
  /** What the writer looked up by itself, on top of what it was given. */
  readonly found: readonly Findable[];
  readonly usage: Usage;
}

export interface Writer {
  write(request: AskRequest, sources: readonly Findable[]): Promise<Written>;
}

export interface Library {
  find(question: string, locale: Locale): readonly Findable[];
}

export interface Allowance {
  /** False when this visitor, or everybody together, has asked enough for now. */
  canAsk(visitor: string): boolean;
  record(visitor: string, usage: Usage): void;
}
