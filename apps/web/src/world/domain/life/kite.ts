import type { Point3 } from '../camera.ts';
import { add, mix } from '../vector.ts';
import { meadow, tall } from './game.ts';
import { handOf, type Stance } from './pose.ts';

/** Where he stands with it, from the middle of the meadow. */
const holds = { x: -0.2, z: 1.35 } as const;
/** Around which it flies, from there: over the road, higher than the trees and than the houses. */
const flies: Point3 = { x: 2.4, y: 7.6, z: -4.4 };

export interface Kite extends Point3 {
  /** It looks at who holds it, and leans on the wind. */
  readonly turn: number;
  readonly roll: number;
}

const wander = (seconds: number): Point3 => ({
  x: Math.sin(seconds * 0.47) * 1.7 + Math.sin(seconds * 1.31) * 0.45,
  y: Math.sin(seconds * 0.73) * 0.8 + Math.sin(seconds * 1.9) * 0.18,
  z: Math.cos(seconds * 0.59) * 0.9,
});

/** The kite, on the map. */
export function kiteAt(seconds: number): Kite {
  const at = add(add(meadow, { x: holds.x, y: 0, z: holds.z }), add(flies, wander(seconds)));
  const [before, after] = [wander(seconds - 0.05), wander(seconds + 0.05)];
  const aside = (after.x - before.x) / 0.1;
  return { ...at, turn: Math.atan2(-flies.x, -flies.z) + aside * 0.08, roll: -aside * 0.32 };
}

/** Who has the string. He gives it some and takes it back, and never looks at anything else. */
export function flyerAt(seconds: number): Stance {
  const kite = kiteAt(seconds);
  const [x, z] = [meadow.x + holds.x, meadow.z + holds.z];
  const pull = Math.sin(seconds * 1.9) * 0.22;
  const gives = Math.max(0, Math.sin(seconds * 0.73));
  return {
    x,
    y: meadow.y,
    z,
    up: 0,
    turn: Math.atan2(kite.x - x, kite.z - z),
    stride: 0,
    effort: 0,
    pose: {
      left: [0.16, 1.35 - pull, 1.05, 0.35],
      right: [0.12, 1.95 + pull, 0.45, 0.2],
      crouch: 0.12 + gives * 0.1,
      lean: -0.12 - gives * 0.06,
      yaw: 0,
      pitch: 0.5,
    },
  };
}

/** A point of the string, from his hand, 0, to the kite, 1. It hangs a bit: it has its own weight. */
export function stringAt(part: number, seconds: number): Point3 {
  const line = mix(handOf(flyerAt(seconds), 'right', tall.mauro), kiteAt(seconds), part);
  return { ...line, y: line.y - Math.sin(part * Math.PI) * 0.42 };
}

export const bows = 7;
/** Its tail goes where the kite was a moment ago, bow by bow. */
export function bowAt(index: number, seconds: number): Kite {
  const late = (index + 1) * 0.12;
  const kite = kiteAt(seconds - late);
  return {
    x: kite.x + Math.sin(seconds * 4.2 - index * 0.8) * 0.05 * (index + 1),
    y: kite.y - 0.86 - index * 0.26,
    z: kite.z + Math.cos(seconds * 3.1 - index * 0.7) * 0.03 * (index + 1),
    turn: kite.turn,
    roll: Math.sin(seconds * 4.2 - index * 0.8) * 0.5,
  };
}
