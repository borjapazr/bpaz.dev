import { describe, expect, it } from 'vitest';

import { smoothRoute } from './smooth-route.ts';

const corners = [
  [0, 0, 0],
  [4, 0, 0],
  [4, 0, 4],
  [0, 0, 4],
] as const;

describe('a way through a few points', () => {
  it('goes through all of them and comes back', () => {
    const way = smoothRoute(corners, true, 0.1);
    const walked = Array.from({ length: 400 }, (_, step) => way.at((way.length * step) / 400));
    for (const [x, , z] of corners) {
      expect(Math.min(...walked.map((at) => Math.hypot(at.x - x, at.z - z)))).toBeLessThan(0.1);
    }
    expect(way.length).toBeGreaterThan(16);
    expect(way.length).toBeLessThan(20);
  });

  it('begins and ends where it says when it is open', () => {
    const way = smoothRoute(corners, false);
    expect(way.at(0)).toMatchObject({ x: 0, z: 0 });
    expect(way.at(way.length).x).toBeCloseTo(0);
    expect(way.at(way.length).z).toBeCloseTo(4);
  });
});
