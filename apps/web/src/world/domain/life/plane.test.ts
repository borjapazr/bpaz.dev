import { describe, expect, it } from 'vitest';

import { flightEvery, planeAt } from './plane.ts';

const seconds = Array.from({ length: flightEvery * 3 }, (_, second) => second);

describe('the plane that goes by (LIF-09)', () => {
  it('is seen now and then, and most of the time there is none', () => {
    const there = seconds.filter((second) => planeAt(second) !== null).length / seconds.length;
    expect(there).toBeGreaterThan(0.2);
    expect(there).toBeLessThan(0.5);
  });

  it('never goes lower than the antenna and its mountain', () => {
    const heights = seconds.flatMap((second) => planeAt(second)?.y ?? []);
    expect(Math.min(...heights)).toBeGreaterThan(23);
  });

  it('comes out of the haze instead of appearing', () => {
    const moments = seconds.flatMap((second) => [
      second,
      second + 0.25,
      second + 0.5,
      second + 0.75,
    ]);
    const arrivals = moments.flatMap((moment) =>
      planeAt(moment - 0.25) ? [] : (planeAt(moment)?.seen ?? []),
    );
    expect(arrivals).not.toHaveLength(0);
    expect(Math.max(...arrivals)).toBeLessThan(0.1);
  });
});
