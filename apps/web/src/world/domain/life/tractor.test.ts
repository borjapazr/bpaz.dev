import { describe, expect, it } from 'vitest';

import { eightyEight, flameAt, flames, parkedTractor, tractorAt, tractorTakes } from './tractor.ts';

describe('a tractor at eighty-eight (LIF-06)', () => {
  it('goes faster and faster, and disappears at the end of the straight', () => {
    const run = Array.from({ length: 28 }, (_, tenth) => tractorAt(1.5 + tenth / 10).metres);
    const steps = run.slice(1).map((metres, index) => metres - (run[index] ?? 0));
    expect(steps).toEqual(steps.toSorted((a, b) => a - b));
    expect(tractorAt(eightyEight - 0.01).charge).toBeGreaterThan(0.95);
    expect(tractorAt(eightyEight + 1).isHere).toBe(false);
  });

  it('is back in its place, as if nothing had happened', () => {
    for (const seconds of [0, tractorTakes, tractorTakes + 60]) {
      expect(tractorAt(seconds)).toMatchObject({
        ...parkedTractor,
        shake: 0,
        charge: 0,
        isHere: true,
      });
    }
  });

  it('leaves two trails of fire, which go out in the order in which they were lit', () => {
    const last = flames.each - 1;
    expect(flameAt(eightyEight - 1, 0)).toBe(0);
    expect(flameAt(eightyEight + 0.6, last)).toBeGreaterThan(0.9);
    expect(flameAt(eightyEight + 2.6, 0)).toBeLessThan(flameAt(eightyEight + 2.6, last));
    expect(flameAt(eightyEight + 6, last)).toBe(0);
  });
});
