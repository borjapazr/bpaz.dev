import { describe, expect, it } from 'vitest';

import { ballAround } from './whereabouts.ts';

/** Sixteen numbers, as the card takes them: a size, and a place at the end. */
const copyAt = (x: number, y: number, z: number, size = 1): number[] =>
  [
    [size, 0, 0, 0],
    [0, size, 0, 0],
    [0, 0, size, 0],
    [x, y, z, 1],
  ].flat();

describe('the ball that fits all the copies of something (PRF-15)', () => {
  it('is round one that is on its own', () => {
    expect(ballAround(copyAt(3, 1, -7), 1, 0.5)).toEqual({ x: 3, y: 1, z: -7, radius: 0.5 });
  });

  it('reaches the farthest ones, and all of each', () => {
    const cars = [...copyAt(-10, 0, 0), ...copyAt(10, 0, 0), ...copyAt(0, 0, 4)];
    const ball = ballAround(cars, 3, 1);
    expect(ball).toMatchObject({ x: 0, y: 0, z: 2 });
    for (const [x, z] of [
      [-10, 0],
      [10, 0],
      [0, 4],
    ] as const) {
      expect(Math.hypot(x, z - 2) + 1).toBeLessThanOrEqual((ball?.radius ?? 0) + 1e-9);
    }
  });

  it('knows that somebody can be bigger than the shape that is drawn', () => {
    expect(ballAround(copyAt(0, 0, 0, 3), 1, 0.5)?.radius).toBeCloseTo(1.5);
  });

  it('does not count whoever has been hidden by making it as big as nothing', () => {
    const popcorn = [...copyAt(0, 0, 0, 0), ...copyAt(40, 2, 9)];
    expect(ballAround(popcorn, 2, 0.1)).toEqual({ x: 40, y: 2, z: 9, radius: 0.1 });
    expect(ballAround(copyAt(0, 0, 0, 0), 1, 0.1)).toBeNull();
  });

  it('only looks at the ones that are being drawn', () => {
    const two = [...copyAt(1, 0, 0), ...copyAt(500, 0, 0)];
    expect(ballAround(two, 1, 1)).toEqual({ x: 1, y: 0, z: 0, radius: 1 });
    expect(ballAround(two, 0, 1)).toBeNull();
  });
});
