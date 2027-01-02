import { describe, expect, it } from 'vitest';

import { smoothLoop } from './loop.ts';

const turn = (height: (angle: number) => number) =>
  Array.from({ length: 128 }, (_, index) => height((index / 128) * Math.PI * 2));
/** Metres from the middle of the place to the line, where how wide it is does not count. */
const wide = 60;
const biggestStep = (heights: readonly number[]) =>
  Math.max(...heights.map((y, index) => Math.abs(y - (heights.at(index - 1) ?? y))));

describe('the line that goes round a place', () => {
  it('lies on flat ground, and goes up and down with a slope', () => {
    expect(
      smoothLoop(
        turn(() => 3),
        wide,
      ).every((y) => Math.abs(y - 3) < 1e-9),
    ).toBe(true);
    const slope = turn((angle) => 5 + 4 * Math.cos(angle));
    expect(
      Math.max(...smoothLoop(slope, wide).map((y, index) => Math.abs(y - (slope[index] ?? 0)))),
    ).toBeLessThan(1e-6);
  });

  it('is soft where the ground is a cliff, and stays over it', () => {
    // Half of the way is sea, and the other half a rock of four metres
    const cliff = turn((angle) => (angle > 1 && angle < 4 ? 4 : 0));
    const line = smoothLoop(cliff, wide);
    expect(biggestStep(cliff)).toBe(4);
    expect(biggestStep(line)).toBeLessThan(0.35);
    expect(line.every((y, index) => y > (cliff[index] ?? 0) - 0.5)).toBe(true);
  });

  it('is a hoop: it leans, and never bends', () => {
    const wild = turn((angle) => 3 + 2 * Math.sin(angle) + 1.5 * Math.cos(angle * 2 + 1));
    const line = smoothLoop(wild, wide);
    const middle = line.map((y, index) => (y + (line[(index + 64) % 128] ?? 0)) / 2);
    expect(Math.max(...middle) - Math.min(...middle)).toBeLessThan(1e-9);
  });

  it('goes through a chimney instead of flying over it', () => {
    const chimney = turn((angle) => (Math.abs(angle - 2) < 0.03 ? 12 : 1));
    expect(Math.max(...smoothLoop(chimney, wide))).toBeLessThan(4);
  });

  it('does not stand on its edge on a hillside: what it goes round is upright (NAV-25)', () => {
    // The School of Telecommunications: four metres up on one side, and four down on the other
    const hill = turn((angle) => 8 + 4 * Math.cos(angle));
    const line = smoothLoop(hill, 8);
    const leans = (Math.max(...line) - Math.min(...line)) / (2 * 8);
    expect(leans).toBeGreaterThan(0.05);
    expect(leans).toBeLessThan(0.16);
  });
});
