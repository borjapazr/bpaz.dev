import { describe, expect, it } from 'vitest';

import { boltOf, flashAt, flashTakes, strikeAt, thunderOf } from './lightning.ts';

const tenMinutes = Array.from({ length: 600 * 20 }, (_, frame) => frame / 20);
const strikes = new Map(
  tenMinutes.flatMap((seconds) => {
    const strike = strikeAt(seconds);
    return strike ? [[strike.index, seconds - strike.since] as const] : [];
  }),
);
const falls = [...strikes.values()];

describe('the lightning of a storm', () => {
  it('falls often enough to be a storm, and leaves the sky in peace in between', () => {
    expect(falls.length).toBeGreaterThan(60);
    const waits = falls.slice(1).map((at, index) => at - (falls[index] ?? 0));
    expect(Math.min(...waits)).toBeGreaterThan(flashTakes);
    expect(Math.max(...waits)).toBeLessThan(30);
  });

  // WCAG 2.3.1: more than three in a second can hurt somebody
  it('never flashes more than three times in a second', () => {
    const steps = Array.from({ length: 101 }, (_, step) => flashAt((step / 100) * flashTakes));
    const peaks = steps.filter(
      (now, index) => now > (steps[index - 1] ?? 0) && now >= (steps[index + 1] ?? 0) && now > 0.1,
    );
    expect(peaks).toHaveLength(2);
    expect(steps.at(-1)).toBeCloseTo(0);
  });

  it('is heard after it is seen, and later and lower the farther it is', () => {
    const [near, far] = [thunderOf({ far: 200 }), thunderOf({ far: 500 })];
    expect(near.wait).toBeGreaterThan(flashTakes);
    expect(far.wait).toBeGreaterThan(near.wait);
    expect(far.loud).toBeLessThan(near.loud);
  });

  it.each([3, 11, 27, 80])('goes from the cloud to the ground: number %i', (index) => {
    const [trunk, ...branches] = boltOf(index);
    expect(trunk?.points[0]?.[1]).toBe(1);
    expect(trunk?.points.at(-1)?.[1]).toBe(0);
    for (const { points } of branches) {
      // Out of the trunk, down and never under the ground
      expect(trunk?.points).toContainEqual(points[0]);
      expect(points.at(-1)?.[1]).toBeLessThan(points[0]?.[1] ?? 0);
      expect(points.at(-1)?.[1]).toBeGreaterThan(-0.05);
    }
  });
});
