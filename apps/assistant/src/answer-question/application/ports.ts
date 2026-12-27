import type { Findable } from '@bpaz/content';
import type { AskRequest, Locale } from '@bpaz/contracts';

import type { Draft, UnfinishedDraft } from '../domain/draft.ts';

export interface Usage {
  readonly inputTokens: number;
  readonly outputTokens: number;
}

/** What a writer tells while it works. The last thing is always what it has written. */
export type WriterStep =
  | { readonly type: 'looking-for'; readonly words: string }
  | { readonly type: 'found'; readonly sources: readonly Findable[] }
  | { readonly type: 'writing'; readonly draft: UnfinishedDraft }
  | { readonly type: 'written'; readonly draft: Draft; readonly usage: Usage };

export interface Material {
  /** The ones that look best first. */
  readonly sources: readonly Findable[];
  /** The place or the article that the visitor is looking at. */
  readonly here: Findable | null;
}

export interface Writer {
  write(request: AskRequest, material: Material): AsyncIterable<WriterStep>;
}

export interface Library {
  find(question: string, locale: Locale): readonly Findable[];
  /** His path, stage by stage: most questions are about it, however they are asked. */
  career(locale: Locale): readonly Findable[];
  /** What the page of an address is about, if it is about one thing. */
  at(address: string): Findable | null;
}

export interface Allowance {
  /** False when this visitor, or everybody together, has asked enough for now. */
  canAsk(visitor: string): boolean;
  record(visitor: string, usage: Usage): void;
}
