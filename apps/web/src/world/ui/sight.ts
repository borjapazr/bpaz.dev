import type { ArticleSummary } from '@bpaz/content';
import type { FestivalId, MomentOfDay, PlaceId, SecretId } from '@bpaz/contracts';

import type { Buoy } from '../domain/life/buoys.ts';
import type { Goal } from '../scene/run-world.ts';

/** What the address asks to see, and the card talks about. Without one, it is the whole map. */
export type Sight =
  | { readonly kind: 'place'; readonly id: PlaceId; readonly isGuided: boolean }
  | { readonly kind: 'article'; readonly id: string; readonly article: ArticleSummary }
  /** Everything that he has written, afloat. */
  | { readonly kind: 'buoys'; readonly id: 'buoys' }
  | { readonly kind: 'festival'; readonly id: FestivalId }
  | { readonly kind: 'secret'; readonly id: SecretId };

/** What the address may ask for, besides a place. */
interface Asked {
  readonly article?: ArticleSummary | undefined;
  readonly festival?: FestivalId | undefined;
  readonly secret?: SecretId | undefined;
  readonly areBuoys?: boolean;
}

/** At what time each secret comes out, or is better seen: in the dark a stone is a shadow. */
export const hourOfSecret: Partial<Readonly<Record<SecretId, MomentOfDay>>> = {
  copita: 'midday',
  'two-magpies': 'sunset',
  mauro: 'midday',
  stone: 'midday',
  tractor: 'midday',
  torc: 'midday',
  bottle: 'midday',
  granary: 'sunset',
  crane: 'sunset',
  speedboat: 'midday',
  galleon: 'sunset',
  whale: 'midday',
  dolphins: 'midday',
  octopus: 'midday',
  nautilus: 'midday',
  swords: 'night',
  saucer: 'night',
  moon: 'night',
  lights: 'night',
  trasno: 'night',
};

export function sightOf(
  place: PlaceId | undefined,
  { article, festival, secret, areBuoys = false }: Asked,
  isGuided = false,
): Sight | null {
  if (place) return { kind: 'place', id: place, isGuided };
  if (article) return { kind: 'article', id: article.slug, article };
  if (areBuoys) return { kind: 'buoys', id: 'buoys' };
  if (secret) return { kind: 'secret', id: secret };
  return festival ? { kind: 'festival', id: festival } : null;
}

/** Two that say the same are the same one, whoever made them. */
export const nameOf = (sight: Sight | null): string =>
  sight ? `${sight.kind} ${sight.id}${'isGuided' in sight && sight.isGuided ? ' guided' : ''}` : '';

/** The same, as the map knows it: an article is its buoy. */
export function goalOf(sight: Sight | null, buoys: readonly Buoy[]): Goal | undefined {
  switch (sight?.kind) {
    case 'place':
      return { place: sight.id, isGuided: sight.isGuided };
    case 'buoys':
      return { buoys: 'all' };
    case 'festival':
      return { festival: sight.id };
    case 'secret':
      return { secret: sight.id };
    case 'article': {
      const buoy = buoys.find(({ article }) => article === sight.id);
      return buoy && { buoy };
    }
    case undefined:
      return undefined;
  }
}
