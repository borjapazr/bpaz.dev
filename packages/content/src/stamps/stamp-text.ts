import type { Localised, StampId } from '@bpaz/contracts';

/** What is written under the drawing of each stamp. Its name is the one of the place. */
export type StampTexts = Localised<Readonly<Record<StampId, string>>>;
