import type { PlaceId } from '@bpaz/contracts';

export interface PlaceLink {
  readonly label: string;
  readonly href: string;
}

export interface PlaceText {
  readonly name: string;
  /** Plain paragraphs. The first one must make sense by itself: search and Jen use it. */
  readonly paragraphs: readonly [string, ...string[]];
  readonly links?: readonly PlaceLink[];
}

export type PlaceTexts = Readonly<Record<PlaceId, PlaceText>>;
