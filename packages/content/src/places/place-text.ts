import type { PlaceId } from '@bpaz/contracts';

export interface PlaceLink {
  readonly label: string;
  readonly href: string;
  /** What is on the other side. */
  readonly text?: string;
}

/** A menu, or the years of a stage. */
export interface PlaceList {
  /** How many paragraphs go before it. */
  readonly after: number;
  readonly rows: readonly { readonly term: string; readonly text: string }[];
}

export interface PlaceText {
  readonly name: string;
  /** Plain paragraphs. The first one must make sense by itself: search and Jen use it. */
  readonly paragraphs: readonly [string, ...string[]];
  readonly list?: PlaceList;
  readonly links?: readonly PlaceLink[];
}

export type PlaceTexts = Readonly<Record<PlaceId, PlaceText>>;
