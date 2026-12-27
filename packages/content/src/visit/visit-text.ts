import type { Localised } from '@bpaz/contracts';

import type { ChapterId, VisitStop } from './route.ts';

export interface VisitText {
  readonly name: string;
  /** To who comes for the first time. */
  readonly invitation: string;
  readonly start: string;
  readonly alone: string;
  /** To who comes back. */
  readonly again: (stops: number) => string;
  readonly chapters: Readonly<Record<ChapterId, string>>;
  readonly where: (chapter: string, number: number, total: number) => string;
  readonly goTo: (chapter: string) => string;
  /** What is seen there and why it is on this map. The rest is on its card. */
  readonly stops: Readonly<Record<VisitStop, string>>;
  readonly more: string;
  readonly leave: string;
  readonly resume: string;
  readonly finish: string;
  readonly end: { readonly title: string; readonly text: string; readonly explore: string };
}
export type VisitTexts = Localised<VisitText>;
