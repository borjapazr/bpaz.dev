import { describe, expect, it } from 'vitest';

import { cowAt, cowOnItsWay, cowsInTheWay, herd, neckTowards } from './herd.ts';

const minute = Array.from({ length: 60 * 30 }, (_, frame) => frame / 30);

describe('cows that are alive (LIF-04)', () => {
  it('eat most of the time, and now and then they look', () => {
    for (const index of herd.keys()) {
      const eating = minute.filter((seconds) => cowAt(seconds, index).low > 0.9).length;
      const looking = minute.filter((seconds) => cowAt(seconds, index).attention > 0.9).length;
      expect(eating).toBeGreaterThan(looking);
      expect(looking).toBeGreaterThan(0);
    }
  });

  it('do not do it all at once, like soldiers', () => {
    const together = minute.filter((seconds) => {
      const looking = herd.filter((_, index) => cowAt(seconds, index).attention > 0.5);
      return looking.length > herd.length * 0.8;
    });
    expect(together.length).toBeLessThan(minute.length * 0.05);
  });

  it('move without a jump', () => {
    for (const [index, seconds] of minute.entries()) {
      const before = cowAt(minute[index - 1] ?? seconds, 3);
      expect(Math.abs(cowAt(seconds, 3).low - before.low)).toBeLessThan(0.05);
    }
  });

  it('turn their neck by the short side, and only as much as a neck turns', () => {
    const cow = { coat: 'blonde', meadow: 'frades', x: 0, y: 0, z: 0, turn: 0 } as const;
    expect(neckTowards(cow, { x: 0, z: 5 })).toBeCloseTo(0);
    expect(neckTowards(cow, { x: 5, z: 5 })).toBeCloseTo(Math.PI / 4);
    expect(neckTowards(cow, { x: -5, z: -1 })).toBe(-1);
  });
});

it('a car waits for every cow that is crossing, and not only for the one in the middle', () => {
  expect(cowsInTheWay(0)).toEqual([]);
  const there = cowsInTheWay(1);
  for (const [index, cow] of herd.entries()) {
    const goal = cowOnItsWay(cow, index, 1);
    if (goal.x === cow.x) continue;
    expect(there.some(({ x, z }) => Math.hypot(x - goal.x, z - goal.z) < 0.45)).toBe(true);
  }
});
