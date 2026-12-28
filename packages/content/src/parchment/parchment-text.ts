import type { Localised } from '@bpaz/contracts';

/** What changes on the map by itself, or is hidden outside of it. */
export const noteIds = ['night', 'weather', 'year', 'sound', 'stamps', 'outside'] as const;
export type NoteId = (typeof noteIds)[number];

/** What the map hides, for who does not find it, or does not want to look for it. */
export interface ParchmentText {
  readonly title: string;
  readonly lead: string;
  readonly open: string;
  readonly close: string;
  /** On the back of each riddle. */
  readonly turn: string;
  /** On the back of it, to see the riddle again. */
  readonly turnBack: string;
  readonly turnAll: string;
  readonly take: string;
  /** For the old code, which a phone cannot type. */
  readonly doIt: string;
  readonly found: string;
  readonly back: string;
  /** For who has asked for less movement: some of them only exist if they move. */
  readonly still: string;
  readonly notesTitle: string;
  readonly notes: Readonly<Record<NoteId, { readonly title: string; readonly text: string }>>;
  readonly seeNight: string;
  readonly seeStorm: string;
}
export type ParchmentTexts = Localised<ParchmentText>;
