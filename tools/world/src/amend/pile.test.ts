import { describe, expect, it } from 'vitest';

import { heap } from './pile.ts';

describe('a heap of stones (WLD-04)', () => {
  /** From one side of a stone to the other. */
  const stone = 0.2;

  it('has every stone on the ground, or on another one', () => {
    const hanging = heap.filter(
      ({ east, south, high }) =>
        high > stone / 2 &&
        !heap.some((other) => {
          const [across, down] = [
            Math.hypot(other.east - east, other.south - south),
            high - other.high,
          ];
          return down > 0.05 && Math.hypot(across, down) < stone;
        }),
    );
    expect(hanging).toEqual([]);
  });

  it('is lower than its milestone, and ends in one stone', () => {
    const highest = Math.max(...heap.map(({ high }) => high));
    expect(highest + stone / 2).toBeLessThan(0.7);
    expect(heap.filter(({ high }) => high === highest)).toHaveLength(1);
  });
});
