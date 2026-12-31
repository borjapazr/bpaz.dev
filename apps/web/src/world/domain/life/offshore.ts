import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';

/** A ship so far away that it hardly moves. It comes up on one side of the horizon and goes down on the other. */
interface Line {
  readonly from: number;
  readonly to: number;
  readonly z: number;
  readonly speed: number;
  /** Seconds with nobody there, between one time and the next: at the least, and how many more there may be. */
  readonly rests: readonly [least: number, more: number];
}

/**
 * The cruise ship goes by behind A Coruña, now and then: a ship that is always there is a drawing. The freighter is what
 * is seen from the lighthouse.
 */
export const ships = {
  cruise: { from: -270, to: 450, z: -430, speed: 3.2, rests: [140, 300] },
  freighter: { from: -500, to: -70, z: -270, speed: 1.6, rests: [30, 90] },
} as const satisfies Readonly<Record<string, Line>>;
export type ShipName = keyof typeof ships;

export interface Cruising {
  readonly x: number;
  /** Under the horizon it is less than zero: a ship comes up from its chimney down. */
  readonly y: number;
  readonly z: number;
  /** 0 looks to the east. */
  readonly turn: number;
}

/** From the first thing that is seen of it to all of it, in metres of its way, and how high it is. */
const comesUp = 80;
const high = 8.5;

/** Always the same number for the same question, from 0 to 1. */
const chance = (trip: number, what: number) => {
  const seed = Math.sin(trip * 127.1 + what * 311.7) * 43_758.545_3;
  return seed - Math.floor(seed);
};

/** Where a ship is, so many seconds after the first one of all its trips. Null while there is nobody. */
export function shipAt(name: ShipName, seconds: number): Cruising | null {
  const { from, to, z, speed, rests }: Line = ships[name];
  const takes = (to - from) / speed;
  let left = seconds;
  for (let trip = 0; ; trip++) {
    if (left < takes) {
      const gone = left * speed;
      const isEastwards = chance(trip, 1) < 0.5;
      const isUp = smoothstep(0, comesUp, gone) * smoothstep(0, comesUp, to - from - gone);
      return {
        x: isEastwards ? from + gone : to - gone,
        y: (isUp - 1) * high,
        z,
        turn: isEastwards ? 0 : Math.PI,
      };
    }
    left -= takes + rests[0] + chance(trip, 2) * rests[1];
    if (left < 0) return null;
  }
}

/** Where a visit may begin, in seconds, for nobody to know if they are going to find it there. */
export const anyMoment = (luck: number): number => luck * 1200;

/** In front of A Coruña it says hello with its horn, once. It is heard from its coast. */
const saysHello = 42;
export const hornPlace: Point3 = { x: 45, y: 3, z: -91 };
export function saysHelloBetween(before: Cruising | null, now: Cruising | null): boolean {
  return !!before && !!now && Math.sign(before.x - saysHello) !== Math.sign(now.x - saysHello);
}
