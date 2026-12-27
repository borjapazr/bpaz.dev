import type { ArticleSummary } from '@bpaz/content';
import type { FestivalId, PlaceId } from '@bpaz/contracts';

import type { Buoy } from '../domain/life/buoys.ts';
import type { Goal } from '../scene/run-world.ts';

/** What the address asks to see, and the card talks about. Without one, it is the whole map. */
export type Sight =
  | { readonly kind: 'place'; readonly id: PlaceId; readonly isGuided: boolean }
  | { readonly kind: 'article'; readonly id: string; readonly article: ArticleSummary }
  | { readonly kind: 'festival'; readonly id: FestivalId };

export function sightOf(
  place: PlaceId | undefined,
  article: ArticleSummary | undefined,
  festival: FestivalId | undefined,
  isGuided = false,
): Sight | null {
  if (place) return { kind: 'place', id: place, isGuided };
  if (article) return { kind: 'article', id: article.slug, article };
  return festival ? { kind: 'festival', id: festival } : null;
}

/** The same, as the map knows it: an article is its buoy. */
export function goalOf(sight: Sight | null, buoys: readonly Buoy[]): Goal | undefined {
  switch (sight?.kind) {
    case 'place':
      return { place: sight.id, isGuided: sight.isGuided };
    case 'festival':
      return { festival: sight.id };
    case 'article': {
      const buoy = buoys.find(({ article }) => article === sight.id);
      return buoy && { buoy };
    }
    case undefined:
      return undefined;
  }
}
