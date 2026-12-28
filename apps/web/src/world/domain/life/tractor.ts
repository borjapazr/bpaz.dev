import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { smoothRoute } from './smooth-route.ts';

/** On the way out of the square of Frades, at the beginning of the straight. */
export const parkedTractor = { x: 39.7, y: 4.63, z: -6.55 } as const;

const way = smoothRoute(
  [
    [parkedTractor.x, parkedTractor.y, parkedTractor.z],
    [41.2, 4.65, -7],
    [43, 4.66, -7.45],
    [48, 4.66, -7.5],
    [54, 4.66, -7.55],
    [59.6, 4.66, -7.6],
  ],
  false,
);
/** Where no car may be when it sets off. */
export const straight = { x: 50, z: -7.5, radius: 11 } as const;

/** Seconds: it shakes, it goes, nobody knows where it is, and it is back. */
const shakes = 1.5;
const runs = 2.96;
const isAway = 8.6;
const comesBack = 1.4;
export const tractorTakes = shakes + runs + isAway + comesBack;
/** When it reaches eighty-eight, and when it is here again. Its music is put together with these two: `tools/sound/orders.ts`. */
export const eightyEight = shakes + runs;
export const comesBackAt = eightyEight + isAway;
/** The last chord goes on for a while once it is back. */
export const scoreTakes = tractorTakes + 2.4;

export interface TractorPose extends Point3 {
  readonly turn: number;
  readonly metres: number;
  /** How much its engine shakes it. */
  readonly shake: number;
  /** The light that grows round it: 1 when it goes. */
  readonly charge: number;
  readonly isHere: boolean;
}

export function tractorAt(seconds: number): TractorPose {
  const home = way.at(0);
  const still = { ...parkedTractor, turn: home.turn, metres: 0, shake: 0, charge: 0, isHere: true };
  if (seconds <= 0 || seconds >= tractorTakes) return still;
  const run = seconds - shakes;
  if (run < 0) return { ...still, shake: smoothstep(0, 0.4, seconds) };
  if (run < runs) {
    const metres = way.length * (run / runs) ** 2.3;
    const { x, y, z, turn } = way.at(metres);
    const charge = smoothstep(runs * 0.55, runs, run);
    return { x, y, z, turn, metres, shake: 0.7, charge, isHere: true };
  }
  const back = seconds - (tractorTakes - comesBack);
  if (back < 0) return { ...still, isHere: false };
  return {
    ...still,
    shake: 1 - smoothstep(0, comesBack, back),
    charge: 1 - smoothstep(0, 0.7, back),
  };
}

export const flames = { each: 34, from: 0.4, burns: 4.2 } as const;

/** Where each flame of the two trails is: 0 is the first one that lights up. */
export function flamePlace(index: number, side: -1 | 1): Point3 {
  const far = flames.from + ((1 - flames.from) * index) / (flames.each - 1);
  const { x, y, z, turn } = way.at(way.length * far);
  return { x: x + Math.sin(turn) * side * 0.42, y: y + 0.02, z: z + Math.cos(turn) * side * 0.42 };
}

/** How high it is, from 0 to 1. The trail lights up behind the wheels and goes out in the same order. */
export function flameAt(seconds: number, index: number): number {
  const part = index / (flames.each - 1);
  const since = seconds - (eightyEight - 0.5) - part * 0.45;
  const until = flames.burns * (0.7 + part * 0.3);
  return smoothstep(0, 0.16, since) * (1 - smoothstep(until * 0.45, until, since));
}
