import type { Point3 } from './camera.ts';
import type { Box } from './vector.ts';

/** Metres that a point of a town may be out of its place in its version from afar. See `tools/world/src/from-afar.ts`. */
const outOfPlace = 0.07;
/** Dots that nobody misses. In a hand they are so small that three of them are a hair. */
const unseen = 1.6;
const unseenInHand = 2.8;
/** On a huge screen a whole country would not be enough. */
const farthest = 140;
/** Who is about to be near enough gets it before, and who goes back and forth does not see it change each time. */
const before = 1.3;
const after = 1.12;

/** From how near a piece has to be drawn with all its faces, with so many dots in a metre at a distance of one. */
export const wholeFrom = (dots: number, isInHand = false): number =>
  Math.min(farthest, (dots * outOfPlace) / (isInHand ? unseenInHand : unseen));

/** Metres from somebody to the nearest thing of a piece. */
export function awayFrom({ from, to }: Box, eye: Point3): number {
  const gap = (axis: 'x' | 'y' | 'z') => Math.max(from[axis] - eye[axis], eye[axis] - to[axis], 0);
  return Math.hypot(gap('x'), gap('y'), gap('z'));
}

/** Whether it is seen with all its faces, if they are here. `isWhole` is how it was seen until now. */
export const isSeenWhole = (away: number, reach: number, isWhole: boolean): boolean =>
  away < reach * (isWhole ? after : 1);

/** Which piece is worth bringing now: the nearest of the ones that are missing. On a phone, only if it is going to be seen. */
export function nextToBring<Piece extends { readonly away: number }>(
  missing: readonly Piece[],
  reach: number,
  onlyWhatIsSeen: boolean,
): Piece | null {
  const [nearest] = missing.toSorted((one, other) => one.away - other.away);
  if (!nearest) return null;
  return onlyWhatIsSeen && nearest.away > reach * before ? null : nearest;
}
