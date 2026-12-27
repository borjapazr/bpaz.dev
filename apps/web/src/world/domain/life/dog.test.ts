import { describe, expect, it } from 'vitest';

import { jointOf, legs, pawOf, sitting, strideOf } from './dog.ts';

const steps = Array.from({ length: 48 }, (_, index) => (index / 48) * Math.PI * 2);

describe('a dog', () => {
  it('has a leg in each corner', () => {
    const corners = legs.map((leg) => jointOf(leg, 'hip').map(Math.sign).join());
    expect(new Set(corners).size).toBe(4);
  });

  it('never puts a paw under the ground when she runs, and lifts all of them', () => {
    for (const leg of legs) {
      const heights = steps.map((step) => pawOf(leg, strideOf(leg, step, 1)).y);
      expect(Math.min(...heights)).toBeGreaterThan(-0.01);
      expect(Math.max(...heights)).toBeGreaterThan(0.09);
    }
  });

  it('brings a leg forward folded, and pushes with it straight', () => {
    for (const leg of legs) {
      const pushing = steps.filter(
        (step) => strideOf(leg, step + 0.01, 1).hip > strideOf(leg, step, 1).hip + 0.001,
      );
      expect(pushing.length).toBeGreaterThan(steps.length / 3);
      expect(Math.max(...pushing.map((step) => strideOf(leg, step, 1).knee))).toBeLessThan(0.03);
    }
  });

  it('sits with her four paws on the ground', () => {
    const heights = legs.map((leg) => {
      const own = leg.end === 'front' ? sitting.front : sitting.hind;
      return pawOf(leg, own, sitting.back).y;
    });
    for (const height of heights) expect(Math.abs(height - 0.02)).toBeLessThan(0.02);
  });
});
