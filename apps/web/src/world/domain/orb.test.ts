import { describe, expect, it } from 'vitest';

import { orbAt } from './orb.ts';

describe('what is up in the sky of the clock (LIF-01)', () => {
  const winter = { rises: 9, sets: 18 };

  it('is the sun by day, highest in the middle, and the moon by night', () => {
    expect(orbAt(13.5, winter)).toEqual({ what: 'sun', height: 1 });
    expect(orbAt(1.5, winter).what).toBe('moon');
    expect(orbAt(1.5, winter).height).toBeCloseTo(1);
    expect(orbAt(23.75, winter).height).toBeCloseTo(orbAt(0, winter).height, 1);
  });

  it('changes one for the other on the horizon, so nothing jumps', () => {
    for (const hour of [winter.rises, winter.sets]) {
      expect(orbAt(hour - 0.01, winter).height).toBeLessThan(0.01);
      expect(orbAt(hour + 0.01, winter).height).toBeLessThan(0.01);
    }
  });
});
