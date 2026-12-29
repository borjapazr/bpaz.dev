import { placeTexts } from '@bpaz/content';
import type { Locale, PlaceId } from '@bpaz/contracts';

import { inShort } from '../shared/i18n/in-short.ts';

/** What a link to a place says about it. On its own, so that who does not go to the map does not bring all of them. */
export function knownPlace(locale: Locale, id: PlaceId) {
  const { name, paragraphs } = placeTexts[locale][id];
  return { name, description: inShort(paragraphs[0]) };
}
