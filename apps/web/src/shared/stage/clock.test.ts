import { describe, expect, it } from 'vitest';

import { secondsBetween } from './clock.ts';

describe('the clock of what moves', () => {
  it('counts the seconds between two frames', () => {
    expect(secondsBetween(1000, 1016)).toBeCloseTo(0.016);
  });

  it('never goes back, though a frame says that it was due before', () => {
    expect(secondsBetween(1005, 1000)).toBe(0);
  });

  it('does not jump after a long wait', () => {
    expect(secondsBetween(0, 60_000)).toBe(0.1);
  });
});
