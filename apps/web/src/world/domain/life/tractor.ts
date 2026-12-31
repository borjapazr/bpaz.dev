import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { smoothRoute } from './smooth-route.ts';

/** On the edge of the square of Frades, half on it and half on the grass, at the beginning of the straight. */
export const parkedTractor = { x: 39.75, y: 4.6, z: -6.42 } as const;

const way = smoothRoute(
  [
    [parkedTractor.x, parkedTractor.y, parkedTractor.z],
    [41.3, 4.65, -6.95],
    [43.2, 4.66, -7.7],
    [45.4, 4.66, -8.1],
    [48, 4.66, -8.16],
    [54, 4.66, -8.18],
    [59.6, 4.66, -8.22],
  ],
  false,
);
/** It overtakes everybody by the other lane, where there is only a bus now and then. */
const otherLane = Array.from({ length: 10 }, (_, step) => ({
  x: 45.5 + step * 1.8,
  z: -8.75,
  radius: 1.05,
}));
/**
 * Where nobody with wheels may be when it sets off: where it crosses the lane of the rest, and the one that it takes. It
 * waited for the whole street to be empty for a time, which was half of the times that somebody pressed it.
 */
export const needsFree = [{ x: 43, z: -7.4, radius: 3.2 }, ...otherLane] as const;
/** Until it has crossed, whoever comes behind waits here. */
export const waitHere = { x: 39.3, z: -8.35 } as const;

/** Seconds: it shakes, it goes, nobody knows where it is, and it is back with the last chord. */
const shakes = 1.5;
const runs = 2.96;
const isAway = 8.6;
const comesBack = 1.4;
export const tractorTakes = shakes + runs + isAway + comesBack;
/** From here on it is on the other lane, and whoever was waiting behind may go on. */
export const hasCrossed = shakes + 1.6;
/** When it reaches eighty-eight. The blow of its music and the one of its engine meet here: `tools/sound/orders.ts`. */
export const eightyEight = shakes + runs;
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
