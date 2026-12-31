/** Losses closer than this are the same trouble. In milliseconds, as all the rest. */
const sameTrouble = 3 * 60_000;
/** Where it has not fitted today it will not fit in a while. After that it is worth trying again. */
const remembers = 24 * 3_600_000;

/** The system has taken the card of the map away. */
export interface Loss {
  readonly at: number;
  /** Somebody was looking. Behind another app every page loses it sooner or later, and it is not for its weight. */
  readonly wasSeen: boolean;
}

/** How the map comes back: whole, asking for less, or only if somebody asks for it. */
export type WayBack = 'as-it-was' | 'lighter' | 'when-asked';

/**
 * What to do when the card goes. A phone takes it from who asks for too much, so the map comes back asking for less. If it
 * goes again it does not insist: Safari closes a page that has lost it three times in half a minute, and that is worse than
 * a map that has to be pressed to come.
 */
export function wayBack(before: readonly Loss[], { at, wasSeen }: Loss): WayBack {
  if (!wasSeen) return 'as-it-was';
  const isAgain = before.some((loss) => loss.wasSeen && at - loss.at < sameTrouble);
  return isAgain ? 'when-asked' : 'lighter';
}

/** Whoever has lost it a while ago begins with the light map. */
export const beginsLight = (before: readonly Loss[], now: number): boolean =>
  before.some(({ at, wasSeen }) => wasSeen && now - at < remembers);
