import type { FestivalId, Localised } from '@bpaz/contracts';

export interface FestivalText {
  readonly name: string;
  readonly text: string;
}
/** What the year brings to the map. Jen reads it too. */
export type FestivalTexts = Localised<Readonly<Record<FestivalId, FestivalText>>>;
