import { describe, expect, it } from 'vitest';

import { boxesOnJetty, pickingAt, porterAt, porterTakes, rowNear } from './harvest.ts';

/** Three rows of a hill, each one a bit bent. */
const vines = [28, 29, 30].flatMap((z) =>
  Array.from({ length: 20 }, (_, index) => ({ x: 60 + index * 0.5, y: 9, z: z - index * 0.03 })),
);

describe('the harvest', () => {
  it('is picked along a row, and nobody jumps to another one', () => {
    const row = rowNear(vines, { x: 65, z: 28.8 }, 5);
    expect(row).toHaveLength(5);
    expect(new Set(row.map(({ z }) => Math.round(z + 0.3)))).toEqual(new Set([29]));
    expect(row.map(({ x }) => x)).toEqual(row.map(({ x }) => x).toSorted((a, b) => a - b));
  });

  it('goes from vine to vine, there and back', () => {
    const seen = Array.from({ length: 700 }, (_, index) => pickingAt(index / 10, 5));
    expect(Math.min(...seen.map(({ vine }) => vine))).toBe(0);
    expect(Math.max(...seen.map(({ vine }) => vine))).toBeGreaterThan(3.9);
    for (const [index, { vine }] of seen.entries()) {
      expect(Math.abs(vine - (seen[index - 1]?.vine ?? vine))).toBeLessThan(0.2);
    }
  });

  it('goes down to the river box by box, until the boat takes them', () => {
    expect(porterAt(1)).toMatchObject({ isLoaded: true, boxes: 0, isDown: true });
    expect(porterAt(porterTakes - 6)).toMatchObject({ isLoaded: false, boxes: 1, isDown: false });
    const most = Array.from({ length: 300 }, (_, index) => porterAt(index * 2).boxes);
    expect(Math.max(...most)).toBe(boxesOnJetty);
    expect(porterAt(porterTakes * (boxesOnJetty + 1) + 1).boxes).toBe(0);
  });
});
