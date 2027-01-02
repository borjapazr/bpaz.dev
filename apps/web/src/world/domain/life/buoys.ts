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

/** The paint of each body goes with its emblem, so that a buoy is known from far away. */
export const paints: Readonly<Record<Emblem, readonly [red: number, green: number, blue: number]>> =
  {
    lamp: [0.612, 0.145, 0.106],
    graph: [0.192, 0.384, 0.282],
    windows: [0.227, 0.349, 0.475],
    hexagon: [0.416, 0.318, 0.455],
    rack: [0.537, 0.384, 0.267],
    cursor: [0.506, 0.388, 0.318],
    // Almost black, as what is behind the drop of its language, and the red one is another
    drop: [0.03, 0.03, 0.034],
  };
/** Where the emblem is, in metres over the water. */
export const signHeight = 3.78;
/** These have a good side, and it looks at where people usually look from. The rest go round. */
const withGoodSide = new Set<Emblem>(['windows', 'hexagon', 'cursor', 'drop']);
export const goodSideOf = (emblem: Emblem): number | null =>
  withGoodSide.has(emblem) ? -0.55 : null;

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
