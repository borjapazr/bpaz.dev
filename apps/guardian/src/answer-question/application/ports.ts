import type { Findable } from '@bpaz/content';
import type { AskRequest, Locale } from '@bpaz/contracts';

import type { Draft } from '../domain/grounding.ts';

export interface Usage {
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export interface LanguageModel {
  write(request: AskRequest, sources: readonly Findable[]): Promise<{ draft: Draft; usage: Usage }>;
}

export interface Library {
  find(question: string, locale: Locale): readonly Findable[];
}

export interface Allowance {
  /** False when this visitor, or everybody together, has asked enough for now. */
  canAsk(visitor: string): boolean;
  record(visitor: string, usage: Usage): void;
}
