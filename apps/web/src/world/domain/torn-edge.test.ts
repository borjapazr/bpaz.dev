import { describe, expect, it } from 'vitest';

import { tornEdge } from './torn-edge.ts';

const tear = { across: 20, down: 40, bite: 10 };
const depths = (edge: string) =>
  [...edge.matchAll(/([\d.]+)px/g)].map(([, depth]) => Number(depth));

describe('a paper that nobody has cut straight (LIF-07)', () => {
  it('is torn the same way each time, and each one in its own', () => {
    expect(tornEdge(3, tear)).toBe(tornEdge(3, tear));
    expect(tornEdge(3, tear)).not.toBe(tornEdge(4, tear));
  });

  it('goes all the way round, and no bite reaches what is written', () => {
    const all = depths(tornEdge(3, tear));
    expect(all).toHaveLength(120);
    expect(Math.max(...all)).toBeLessThanOrEqual(11);
    expect(Math.max(...all)).toBeGreaterThan(5);
    expect(Math.min(...all)).toBeLessThan(2);
  });
});
