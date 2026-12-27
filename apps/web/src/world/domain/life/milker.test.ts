import { describe, expect, it } from 'vitest';

import { chewingAt, flickAt, interestOf, tailAt } from './milker.ts';

const moments = Array.from({ length: 1200 }, (_, index) => index / 30);

describe('the cow at the door', () => {
  it('chews most of the time, and rests to swallow', () => {
    const busy = moments.filter((seconds) => Math.abs(chewingAt(seconds).aside) > 0.01);
    expect(busy.length / moments.length).toBeGreaterThan(0.6);
    expect(Math.abs(chewingAt(12.2).aside)).toBe(0);
    for (const seconds of moments) expect(chewingAt(seconds).open).toBeGreaterThanOrEqual(0);
  });

  it('looks at who is near as far as the door lets her', () => {
    expect(interestOf(3, { yaw: 1.1, pitch: 0.4 }, 5)).toEqual({ yaw: 0.62, pitch: 0.26 });
    expect(interestOf(3, { yaw: 1.1, pitch: 0.4 }, 60).yaw).toBeLessThan(0.5);
  });

  it('has flies, but not all the time', () => {
    for (const ear of [0, 1] as const) {
      const moved = moments.filter((seconds) => flickAt(seconds, ear) !== 0);
      expect(moved.length).toBeGreaterThan(20);
      expect(moved.length / moments.length).toBeLessThan(0.2);
    }
    expect(Math.max(...moments.map(tailAt))).toBeLessThan(0.7);
  });
});
