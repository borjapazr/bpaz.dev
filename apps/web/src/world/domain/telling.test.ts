import { describe, expect, it } from 'vitest';

import { createTelling } from './telling.ts';

describe('what Jen says when something is pressed', () => {
  it('is said once, although the eight letters fall one after another', () => {
    const isWorthSaying = createTelling(() => 0);
    const letters = Array.from({ length: 7 }, () => isWorthSaying('letters', 0));
    expect(letters.filter(Boolean)).toHaveLength(1);
    // The last one says something else
    expect(isWorthSaying('letters', 1)).toBe(true);
  });

  it('can be said again to whoever comes back a while later', () => {
    let time = 0;
    const isWorthSaying = createTelling(() => time);
    expect(isWorthSaying('copita', 0)).toBe(true);
    time = 60_000;
    expect(isWorthSaying('copita', 0)).toBe(false);
    time = 200_000;
    expect(isWorthSaying('copita', 0)).toBe(true);
  });

  it('never leaves a bottle without its paper, nor a scene without its words', () => {
    const isWorthSaying = createTelling(() => 0);
    expect([0, 0, 1].map((saying) => isWorthSaying('bottle', saying))).toEqual([true, true, true]);
    expect([0, 0].map((saying) => isWorthSaying('galleon', saying))).toEqual([true, true]);
  });
});
