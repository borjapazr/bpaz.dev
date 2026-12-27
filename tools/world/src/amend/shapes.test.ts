import { describe, expect, it } from 'vitest';

import { box, disc, distanceTo, path, roomOf } from './shapes.ts';

describe('a piece of the map seen from above', () => {
  it('knows how far its edge is, and that inside is less than zero', () => {
    expect(distanceTo(disc(2, 3, 1), 2, 3)).toBe(-1);
    expect(distanceTo(disc(2, 3, 1), 5, 3)).toBe(2);
    expect(distanceTo(box(0, 0, 4, 2), 0, 0)).toBe(-1);
    expect(distanceTo(box(0, 0, 4, 2), 5, 0)).toBe(3);
    expect(distanceTo(box(0, 0, 4, 2), 5, 5)).toBe(5);
  });

  it('turns against the clock, as everything on the map', () => {
    const turned = box(0, 0, 4, 1, Math.PI / 2);
    expect(distanceTo(turned, 0, 1.9)).toBeLessThan(0);
    expect(distanceTo(turned, 1.9, 0)).toBeGreaterThan(1);
  });

  it('follows a path round its corners', () => {
    const way = path(1, [0, 0], [10, 0], [10, 10]);
    expect(distanceTo(way, 5, 0.2)).toBeCloseTo(-0.3);
    expect(distanceTo(way, 10, 5)).toBe(-0.5);
    expect(distanceTo(way, 5, 5)).toBe(4.5);
  });

  it('has room for all of it', () => {
    expect(roomOf(path(2, [0, 0], [4, -3]), 1)).toEqual({ west: -2, east: 6, north: -5, south: 2 });
  });
});
