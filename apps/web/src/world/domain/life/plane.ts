import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';

/** Seconds that it takes to go over the country, and seconds until the next one. */
const crosses = 46;
const rests = 95;
export const flightEvery = crosses + rests;

/** Where each one comes from and goes to: some to Lavacolla, some from it, and one that only goes by. */
const ways = [
  { from: [-190, 44, 120], to: [150, 26, -70], lands: true },
  { from: [120, 24, 130], to: [-170, 58, -150], lands: false },
  { from: [-60, 62, -210], to: [120, 62, 190], lands: false },
] as const;

export interface Flying extends Point3 {
  readonly turn: number;
  /** The nose up, and the wing down in a turn. */
  readonly climb: number;
  readonly bank: number;
  /** From 0 to 1: it comes out of the haze, and goes back into it. */
  readonly seen: number;
  /** The white one of the belly blinks once a second, and the ones of the wings never do. */
  readonly strobe: number;
}

/** Where the plane is at a moment. Null while there is none. */
export function planeAt(seconds: number): Flying | null {
  const time = seconds + crosses * 0.2;
  const number = Math.floor(time / flightEvery);
  const since = time - number * flightEvery;
  const way = ways[((number % ways.length) + ways.length) % ways.length];
  if (!way || since > crosses) return null;
  const part = since / crosses;
  const mix = (axis: 0 | 1 | 2) => way.from[axis] + (way.to[axis] - way.from[axis]) * part;
  const [east, south] = [way.to[0] - way.from[0], way.to[2] - way.from[2]];
  const far = Math.hypot(east, south);
  const curve = Math.sin(part * Math.PI) * 14;
  // A wide turn, and not a ruler
  return {
    x: mix(0) + (south / far) * curve,
    y: mix(1),
    z: mix(2) - (east / far) * curve,
    turn: Math.atan2(east, south) - (Math.cos(part * Math.PI) * 14 * Math.PI) / far,
    climb: Math.atan2(way.to[1] - way.from[1], far) + (way.lands ? 0.05 : 0),
    bank: Math.sin(part * Math.PI) * 0.16,
    seen: smoothstep(0, 0.1, part) * (1 - smoothstep(0.9, 1, part)),
    strobe: smoothstep(0.9, 0.95, seconds % 1),
  };
}
