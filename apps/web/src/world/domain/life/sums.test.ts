import { describe, expect, it } from 'vitest';

import { sitterAt, sumTakes } from './sums.ts';

const moments = Array.from({ length: 600 }, (_, index) => (index / 600) * sumTakes);
const visitor = { glance: { yaw: -0.8, pitch: 0.1 }, away: 6 };

describe('who does sums on the bench', () => {
  it('looks at the paper while he writes, and up while he thinks', () => {
    expect(sitterAt(3).head.pitch).toBeLessThan(-0.3);
    expect(sitterAt(9.5).head.pitch).toBeGreaterThan(0.1);
    expect(sitterAt(9.5).lift).toBeGreaterThan(sitterAt(3).lift + 0.1);
  });

  it('looks at who is near, but only between two sums', () => {
    expect(sitterAt(9.5, visitor).head.yaw).toBeCloseTo(visitor.glance.yaw);
    expect(sitterAt(9.5, visitor).head.pitch).toBeCloseTo(visitor.glance.pitch);
    expect(sitterAt(3, visitor)).toEqual(sitterAt(3));
    expect(sitterAt(9.5, { ...visitor, away: 40 })).toEqual(sitterAt(9.5));
  });

  it('never moves his head as a bird, nor goes through the notebook', () => {
    for (const seconds of moments) {
      const [now, soon] = [sitterAt(seconds, visitor), sitterAt(seconds + 1 / 60, visitor)];
      expect(Math.abs(now.head.yaw - soon.head.yaw), `at ${seconds}`).toBeLessThan(0.05);
      expect(now.lift).toBeGreaterThanOrEqual(0);
    }
  });
});
