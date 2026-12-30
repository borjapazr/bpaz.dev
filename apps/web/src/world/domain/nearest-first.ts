import type { Point3 } from './camera.ts';
import type { Box } from './vector.ts';

/** Metres that a point of a town may be out of its place in its version from afar. See `tools/world/src/from-afar.ts`. */
const outOfPlace = 0.07;
/** On a huge screen a whole country would not be enough. */
const farthest = 140;
/** Who goes back and forth does not see it change each time. */
const after = 1.12;

/** How much room the device has for towns with all their faces: a computer, a phone, and a phone where it did not fit. */
export type Room = 'plenty' | 'little' | 'least';

interface Rules {
  /** Dots that nobody misses. In a hand they are so small that three of them are a hair. */
  readonly unseen: number;
  /** A town comes from this many times farther than where it is seen: who is about to be near finds it there. */
  readonly comes: number;
  /** And it goes from here on. Whoever only takes a step back finds it still there. */
  readonly goes: number;
}
const rules: Readonly<Record<Room, Rules>> = {
  plenty: { unseen: 1.6, comes: Infinity, goes: Infinity },
  little: { unseen: 2.8, comes: 1.3, goes: 1.8 },
  least: { unseen: 2.8, comes: 1, goes: 1.25 },
};

/** From how near a piece has to be drawn with all its faces, with so many dots in a metre at a distance of one. */
export const wholeFrom = (dots: number, room: Room): number =>
  Math.min(farthest, (dots * outOfPlace) / rules[room].unseen);

/** Metres from somebody to the nearest thing of a piece. */
export function awayFrom({ from, to }: Box, eye: Point3): number {
  const gap = (axis: 'x' | 'y' | 'z') => Math.max(from[axis] - eye[axis], eye[axis] - to[axis], 0);
  return Math.hypot(gap('x'), gap('y'), gap('z'));
}

/** Whether it is seen with all its faces, if they are here. `isWhole` is how it was seen until now. */
export const isSeenWhole = (away: number, reach: number, isWhole: boolean): boolean =>
  away < reach * (isWhole ? after : 1);

/**
 * Whether one with all its faces still earns its room. In a hand there is little of it: with all the towns of a walk
 * inside, the phone took the card away from the map.
 */
export const isWorthKeeping = (away: number, reach: number, room: Room): boolean =>
  away < reach * rules[room].goes;

/** Which piece is worth bringing now: the nearest of the ones that are missing. On a phone, only if it is going to be seen. */
export function nextToBring<Piece extends { readonly away: number }>(
  missing: readonly Piece[],
  reach: number,
  room: Room,
): Piece | null {
  const [nearest] = missing.toSorted((one, other) => one.away - other.away);
  return nearest && nearest.away <= reach * rules[room].comes ? nearest : null;
}
