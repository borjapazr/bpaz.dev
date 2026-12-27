/** On the bare rock next to the hillfort, looking at the river. */
export const rockingStone = { x: -18.2, z: 23.4, turn: 0.5 } as const;

const swing = 1.7;
const calmsIn = 2.1;
const most = 0.085;
export const rockingLasts = 9;

/**
 * How much it leans so many seconds after a push, in radians. Tons of granite are slow: the first swing
 * takes almost two seconds, and each one is a bit smaller than the one before.
 */
export function leanAt(seconds: number, strength = 1): number {
  if (seconds < 0 || seconds > rockingLasts) return 0;
  const fades = Math.exp(-seconds / calmsIn) * (1 - seconds / rockingLasts);
  return most * strength * fades * Math.sin((seconds / swing) * Math.PI * 2);
}

/** The moments when it touches the rock, which is when it sounds. */
export const knocks: readonly number[] = [0.43, 1.28, 2.13].map((moment) => moment * (swing / 1.7));
