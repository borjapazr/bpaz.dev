/** A page that was hidden, or that got stuck, does not jump: it goes on from where it was. */
const longest = 0.1;

/**
 * The seconds between two frames, never less than none. The hour that a frame brings is the one at which it was due, and
 * it can be before the one that `performance.now()` said a moment ago.
 */
export function secondsBetween(before: number, now: number): number {
  return Math.min(longest, Math.max(0, (now - before) / 1000));
}
