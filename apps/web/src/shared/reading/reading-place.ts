/** Where somebody is in a text: in which part of it, and how much of that part is behind them. */
export interface ReadingPlace {
  /** The part, or -1 before the first one. */
  readonly index: number;
  readonly part: number;
}

/**
 * The line of the screen where the eyes are. It goes down while the page goes up, from near the top to near
 * the bottom: that is how the first part and the last one get their turn too.
 */
export const eyesAt = (screen: number, scrolled: number): number =>
  screen * (0.2 + 0.62 * Math.min(1, Math.max(0, scrolled)));

/** `tops` are where each part begins on the screen, and `end`, where the text finishes. */
export function readingPlace(tops: readonly number[], end: number, eyes: number): ReadingPlace {
  const index = tops.findLastIndex((top) => top <= eyes);
  if (index < 0) return { index: -1, part: 0 };
  const from = tops[index] ?? 0;
  const to = tops[index + 1] ?? end;
  return { index, part: Math.min(1, Math.max(0, (eyes - from) / Math.max(1, to - from))) };
}
