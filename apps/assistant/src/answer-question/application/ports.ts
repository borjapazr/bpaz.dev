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
  /**
   * Keeps a place for one question, and counts it as if it were as dear as they get. Null when this visitor, or everybody
   * together, has asked enough for now, or when too many are being answered at once.
   */
  reserve(visitor: string): Place | null;
}

export interface Place {
  /** What it has cost in the end. */
  settle(usage: Usage): void;
  /** Always, also when nobody knows what it has cost: then it counts as what was kept for it. */
  leave(): void;
}
