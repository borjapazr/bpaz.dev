import { describe, expect, it } from 'vitest';

import { paceIn, strollAt } from './stroll.ts';

const metre = Array.from({ length: 100 }, (_, index) => strollAt(index / 100));

describe('somebody who walks', () => {
  it('puts one leg in front of the other, and then the other one', () => {
    const swings = metre.map(({ swing }) => swing);
    expect(Math.max(...swings)).toBeCloseTo(0.45, 1);
    expect(Math.min(...swings)).toBeCloseTo(-0.45, 1);
  });

  it('is taller with the legs together, and never flies', () => {
    const [still] = metre;
    expect(still?.rise).toBe(Math.max(...metre.map(({ rise }) => rise)));
    expect(metre.every(({ rise }) => rise >= 0 && rise < 0.03)).toBe(true);
  });

  it('hurries when it rains', () => {
    expect(paceIn(0, 0.4)).toBe(0.4);
    expect(paceIn(1, 0.4)).toBeCloseTo(0.6);
  });
});
