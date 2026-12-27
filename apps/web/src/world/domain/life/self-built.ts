/** How long it takes to build itself, and to go. In seconds. */
const builds = 5.2;
const leaves = 3.4;
/** What is left of the time for the last part to come down, from 0 to 1. */
export const comesDownIn = 0.22;

/** How much of it is there after some seconds: from nothing, 0, to complete, 1. */
export function builtAfter(built: number, elapsed: number, isNight: boolean): number {
  return isNight ? Math.min(1, built + elapsed / builds) : Math.max(0, built - elapsed / leaves);
}

/**
 * When it is the turn of a part, from 0 to 1. From the floor to the sign on the roof, and not in ranks:
 * the ones of the same height come one after another.
 */
export function turnOf(height: number, lowest: number, highest: number, own: number): number {
  const up = highest > lowest ? (height - lowest) / (highest - lowest) : 0;
  return (1 - comesDownIn) * Math.min(1, Math.max(0, up * 0.78 + own * 0.22));
}
