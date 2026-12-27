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
  readonly code: string;
  readonly story: string;
  readonly lessons: string;
}
export type MakingTexts = Localised<MakingText>;
