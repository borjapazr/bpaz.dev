import type { BoatKind } from '@bpaz/map-data';

interface Boat {
  /** How long the foam that it leaves is, in metres, when it is on its way. */
  readonly wake: number;
  /** Where its light is: ahead of its middle, and over the water. As `art/pieces/boats.py` has its mast. */
  readonly lamp: readonly [ahead: number, up: number];
  /** How much a good day moves it, next to the rest: a deck as wide as a table hardly notices. */
  readonly sways: number;
}

export const fleet: Readonly<Record<BoatKind, Boat>> = {
  trawler: { wake: 10, lamp: [0.62, 2.42], sways: 0.8 },
  seiner: { wake: 11, lamp: [0.35, 2.68], sways: 0.75 },
  potter: { wake: 8, lamp: [-0.45, 2.24], sways: 1.05 },
  mussel: { wake: 9, lamp: [1.38, 1.42], sways: 0.6 },
  // Nobody puts a bulb on a dorna: it is a lantern, at the feet of who steers
  dorna: { wake: 6, lamp: [-1.42, 0.86], sways: 1.35 },
  launch: { wake: 13, lamp: [-1.5, 0.92], sways: 1.3 },
};

/** For a while the whole fleet goes at another pace, all of them the same: between them nobody gets nearer to anybody. */
export interface Haste {
  /** Times its usual speed. */
  readonly pace: number;
  /** Seconds. One more is for coming back to its own. */
  readonly lasts: number;
}
const within = (value: number, most: number) => Math.min(most, Math.max(0, value));
/** Seconds that the fleet has sailed, so many seconds after it was asked. It takes one to change, and one to change back. */
export function sailed({ pace: times, lasts }: Haste, seconds: number): number {
  const [comes, stays, goes] = [
    within(seconds, 1),
    within(seconds - 1, lasts - 1),
    within(seconds - lasts, 1),
  ];
  return lasts === 0
    ? seconds
    : seconds + (times - 1) * (comes ** 2 / 2 + stays + goes - goes ** 2 / 2);
}
