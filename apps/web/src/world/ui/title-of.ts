import { festivalTexts, placeTexts, secretTexts, siteTexts } from '@bpaz/content';
import type { Locale } from '@bpaz/contracts';

import type { Sight } from './sight.ts';

/** What the card is called: as what they are looking at, or as the whole map. */
export function titleOf(sight: Sight | null, locale: Locale): string {
  if (!sight) return siteTexts[locale].world.title;
  switch (sight.kind) {
    case 'place':
      return placeTexts[locale][sight.id].name;
    case 'article':
      return sight.article.title;
    case 'buoys':
      return siteTexts[locale].writing.title;
    case 'festival':
      return festivalTexts[locale][sight.id].name;
    case 'secret':
      return secretTexts[locale][sight.id].name;
  }
}
