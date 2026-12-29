import type { Point3 } from '../camera.ts';

/**
 * The hórreo keeps open source, and between its boards there are lights in rows, as in a rack of servers. Each row is a
 * wire, and what goes along it is a packet: it leaves from one end and arrives at the other. Here is where each light
 * is and what is on its way, and `scene/life/rack.ts` draws it.
 */

/** The middle of the hórreo, on the map, and towards where its long walls go. */
const middle = { x: 66.2, z: -13 } as const;
const turn = Math.atan2(0.58, 3.58);
const along = { x: Math.cos(turn), z: -Math.sin(turn) } as const;
const outwards = { x: Math.sin(turn), z: Math.cos(turn) } as const;
/** From the middle to in front of the boards. */
const wall = 0.535;
/** Between one pillar and the next there is a wall of boards, and across each one there is a beam. */
const boards = [
  [-1.6, -0.72],
  [-0.46, 0.46],
  [0.72, 1.6],
] as const;
const heights = [5.72, 5.85, 6.09, 6.22] as const;
const lampsOnEach = 8;

export const columns = boards.length * lampsOnEach;
/** Four on each side of the hórreo. */
export const rows = heights.length * 2;

export interface Lamp extends Point3 {
  readonly row: number;
  readonly column: number;
  /** Towards where it looks. */
  readonly outwards: { readonly x: number; readonly z: number };
}

export const lamps: readonly Lamp[] = [1, -1].flatMap((side, wallIndex) =>
  heights.flatMap((y, height) =>
    boards.flatMap(([from, to], board) =>
      Array.from({ length: lampsOnEach }, (_, index): Lamp => {
        const far = from + ((to - from) * index) / (lampsOnEach - 1);
        return {
          x: middle.x + along.x * far + outwards.x * wall * side,
          y,
          z: middle.z + along.z * far + outwards.z * wall * side,
          row: wallIndex * heights.length + height,
          column: board * lampsOnEach + index,
          outwards: { x: outwards.x * side, z: outwards.z * side },
        };
      }),
    ),
  ),
);

/** Where its sound comes from. */
export const rackPlace: Point3 = { x: middle.x, y: 5.98, z: middle.z };

/** What goes along a row. */
export interface Packet {
  /** At which column its head is. */
  readonly head: number;
  /** Towards the last column, or towards the first one. */
  readonly way: 1 | -1;
  /** How many lamps it takes. */
  readonly long: number;
  /** Which of the inks of the lamps: most are green, and one in many is red, because it is lost and comes again. */
  readonly ink: 0 | 1 | 2 | 3;
}

/** Always the same number for the same question, from 0 to 1. */
function chance(row: number, turnOfIt: number, what: number): number {
  const seed = Math.sin(row * 127.1 + turnOfIt * 311.7 + what * 74.7) * 43_758.545_3;
  return seed - Math.floor(seed);
}

/** How long the turn of each row is, in seconds, and what part of it its packet takes to go from end to end. */
const turnOf = (row: number): number => 1.7 + chance(row, 0, 0) * 1.3;
const onItsWay = 0.6;
const turnAt = (row: number, seconds: number): number => seconds / turnOf(row) + row * 0.37;

/** Not in each turn is there something to carry. When somebody comes to look, there is more. */
const isBusy = (row: number, turnNumber: number, attention: number): boolean =>
  chance(row, turnNumber, 1) < 0.5 + attention * 0.4;

/** What is on its way along a row at a moment, if there is something. `attention` goes from 0 to 1. */
export function packetOn(row: number, seconds: number, attention: number): Packet | null {
  const now = turnAt(row, seconds);
  const turnNumber = Math.floor(now);
  const part = (now - turnNumber) / onItsWay;
  if (part > 1 || !isBusy(row, turnNumber, attention)) return null;
  const way = chance(row, turnNumber, 2) < 0.5 ? 1 : -1;
  const long = 1 + Math.floor(chance(row, turnNumber, 3) * 4);
  const luck = chance(row, turnNumber, 4);
  const ink = luck < 0.58 ? 0 : luck < 0.82 ? 1 : luck < 0.95 ? 2 : 3;
  // It comes in from outside, and goes out whole
  const gone = part * (columns + long) - 0.5;
  return { head: way === 1 ? gone : columns - 1 - gone, way, long, ink };
}

/** The rows whose packet has arrived between two moments: each one is a bip. */
export function arrivedBetween(from: number, to: number, attention: number): readonly number[] {
  return Array.from({ length: rows }, (_, row) => row).filter((row) => {
    const [before, after] = [turnAt(row, from) - onItsWay, turnAt(row, to) - onItsWay];
    const arrived = Math.floor(after);
    return arrived > Math.floor(before) && isBusy(row, arrived, attention);
  });
}

/** Nobody there, and somebody who has come to see it: in metres from the eye. */
const [near, far] = [15, 26];

/** From 0 to 1, how much somebody is looking at the rack from here. */
export function attentionFrom({ x, y, z }: Point3): number {
  const away = Math.hypot(x - rackPlace.x, y - rackPlace.y, z - rackPlace.z);
  const part = Math.min(1, Math.max(0, (far - away) / (far - near)));
  return part * part * (3 - 2 * part);
}
