import type { Emblem } from '@bpaz/contracts';
import { buoysOnMap, fartherBuoys, type PointOnMap } from '@bpaz/map-data';

/** What the sea knows about an article. */
export interface Afloat {
  readonly slug: string;
  readonly title: string;
  readonly emblem: Emblem;
  readonly published: string;
}

export interface Buoy extends PointOnMap {
  readonly emblem: Emblem;
  readonly article: string;
  /** From 0, just painted, to 1, years at sea. */
  readonly wear: number;
}

/** How long it takes the sea to eat the paint, in days. */
const paintLasts = 1200;
const day = 86_400_000;

/**
 * Which buoy is each article. The newest floats next to the lighthouse and the rest drift away. There is
 * no buoy without an article: an empty one is a promise.
 */
export function launch(articles: readonly Afloat[], today: Date): readonly Buoy[] {
  const newestFirst = articles.toSorted((one, other) =>
    other.published.localeCompare(one.published),
  );
  return [...buoysOnMap, ...fartherBuoys].flatMap(({ x, y, z }, place): Buoy[] => {
    const article = newestFirst[place];
    if (!article) return [];
    const age = (today.getTime() - new Date(article.published).getTime()) / day;
    const wear = Math.min(1, Math.max(0, age / paintLasts));
    return [{ x, y, z, emblem: article.emblem, article: article.slug, wear }];
  });
}
