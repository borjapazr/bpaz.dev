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
  /** Null while nobody has written it: it floats there, waiting. */
  readonly article: string | null;
  /** From 0, just painted, to 1, years at sea. */
  readonly wear: number;
}

/** How long it takes the sea to eat the paint, in days. */
const paintLasts = 1200;
const day = 86_400_000;

/**
 * Which buoy is each article. The newest floats next to the lighthouse and the rest drift away. The
 * drawing of the front page has one of each emblem, so the ones without an article keep their place.
 */
export function launch(articles: readonly Afloat[], today: Date): readonly Buoy[] {
  const newestFirst = articles.toSorted((one, other) =>
    other.published.localeCompare(one.published),
  );
  const used = new Set(newestFirst.map(({ emblem }) => emblem));
  const waiting = buoysOnMap.map(({ emblem }) => emblem).filter((emblem) => !used.has(emblem));
  return [...buoysOnMap, ...fartherBuoys].flatMap(({ x, y, z }, place): Buoy[] => {
    const article = newestFirst[place];
    if (article) {
      const age = (today.getTime() - new Date(article.published).getTime()) / day;
      const wear = Math.min(1, Math.max(0, age / paintLasts));
      return [{ x, y, z, emblem: article.emblem, article: article.slug, wear }];
    }
    const emblem = place < buoysOnMap.length ? waiting[place - newestFirst.length] : undefined;
    return emblem ? [{ x, y, z, emblem, article: null, wear: 0.25 }] : [];
  });
}
