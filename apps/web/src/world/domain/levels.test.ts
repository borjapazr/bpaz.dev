import { describe, expect, it } from 'vitest';

import { awayFrom, levelOf, type Sight } from './levels.ts';

/** Somebody who looks to the north from the height of a tree, with a lens as wide as high. */
const sight: Sight = {
  x: 0,
  y: 2,
  z: 0,
  ahead: [0, 0, -1],
  right: [1, 0, 0],
  up: [0, 1, 0],
  sides: [-0.3, 0.3, -0.3, 0.3],
  dots: 1600,
};
const tree = { y: 2, radius: 0.6 };

describe('with how much detail something is drawn (PRF-11)', () => {
  it('has all its leaves next to who looks, and a few faces far away', () => {
    expect(levelOf(sight, { ...tree, x: 0, z: -12 }, 1)).toBe('near');
    expect(levelOf(sight, { ...tree, x: 0, z: -160 }, 1)).toBe('far');
  });

  it('is not drawn behind them, nor out of the screen', () => {
    expect(levelOf(sight, { ...tree, x: 0, z: 9 }, 1)).toBe('none');
    expect(levelOf(sight, { ...tree, x: 40, z: -50 }, 1)).toBe('none');
    expect(levelOf(sight, { ...tree, x: 0, y: 40, z: -50 }, 1)).toBe('none');
  });

  it('is there before it comes in', () => {
    // At this distance the screen ends at fifteen metres
    expect(awayFrom(sight, 15.5, 2, -50, 0.6)).toBeGreaterThan(0);
    expect(awayFrom(sight, 19, 2, -50, 0.6)).toBe(-1);
  });

  it('forgets what is thinner than a dot, however tall it is', () => {
    const blade = { x: 0, y: 2, z: -30, radius: 0.15 };
    expect(levelOf(sight, blade, 0.03)).not.toBe('none');
    expect(levelOf(sight, { ...blade, z: -140 }, 0.03)).toBe('none');
  });

  it('needs less on a small screen', () => {
    const phone = { ...sight, dots: 700 };
    const place = { ...tree, x: 0, z: -45 };
    expect(levelOf(sight, place, 1)).toBe('near');
    expect(levelOf(phone, place, 1)).toBe('far');
  });
});
