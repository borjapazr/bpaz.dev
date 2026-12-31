import type { Localised } from '@bpaz/contracts';

interface Section {
  readonly title: string;
  readonly text: string;
}

export const makingIds = [
  'website',
  'drawing',
  'world',
  'models',
  'fits',
  'jen',
  'agents',
  'sketches',
  'help',
] as const;
export type MakingId = (typeof makingIds)[number];

/** How the site is made, for whoever looks under the bonnet. Jen reads it too. */
export interface MakingText {
  readonly title: string;
  readonly lead: string;
  readonly sections: Readonly<Record<MakingId, Section>>;
  /** The long story, as an article. */
  readonly article: string;
  readonly code: string;
  readonly story: string;
  readonly lessons: string;
}
export type MakingTexts = Localised<MakingText>;
