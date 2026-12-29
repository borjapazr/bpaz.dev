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
