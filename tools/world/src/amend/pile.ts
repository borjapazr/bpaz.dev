/** Where a stone of a heap goes: how far from the middle of it, and how high its own middle is over the ground. */
export interface Stone {
  readonly east: number;
  readonly south: number;
  readonly high: number;
}

/** Rings, from the ground to the one on top: how many stones, how far from the middle and how high. */
const rings = [
  [11, 0.37, 0.07],
  [6, 0.2, 0.07],
  [1, 0, 0.08],
  [8, 0.28, 0.19],
  [4, 0.11, 0.2],
  [5, 0.17, 0.31],
  [1, 0, 0.32],
  [3, 0.08, 0.42],
  [1, 0, 0.52],
] as const;

/** A heap of stones as the ones that people leave next to a way, one each. Each ring is between the stones that hold it. */
export const heap: readonly Stone[] = rings.flatMap(([stones, away, high], ring) =>
  Array.from({ length: stones }, (_, index) => {
    const turn = ((index + ring / 2) / stones) * Math.PI * 2;
    return { east: Math.cos(turn) * away, south: Math.sin(turn) * away, high };
  }),
);
