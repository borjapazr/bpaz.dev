import { describe, expect, it } from 'vitest';

import { builtAfter, comesDownIn, turnOf } from './self-built.ts';

describe('LP45 builds itself at nightfall (WLD-11)', () => {
  it('is complete a few seconds after the night comes, and gone after the day does', () => {
    let built = 0;
    for (let frame = 0; frame < 6 * 60; frame++) built = builtAfter(built, 1 / 60, true);
    expect(built).toBe(1);
    for (let frame = 0; frame < 4 * 60; frame++) built = builtAfter(built, 1 / 60, false);
    expect(built).toBe(0);
  });

  it('goes from the floor to the sign on the roof', () => {
    expect(turnOf(4, 4, 9, 0)).toBe(0);
    expect(turnOf(9, 4, 9, 0)).toBeGreaterThan(turnOf(6, 4, 9, 1));
  });

  it('leaves time for the last part to come down', () => {
    expect(turnOf(9, 4, 9, 1) + comesDownIn).toBeLessThanOrEqual(1);
    expect(turnOf(4, 4, 4, 0.5)).toBeLessThan(1);
  });
});
