import { describe, expect, it } from 'vitest';

import { createRoute } from './route.ts';

/** Ten metres to the east, ten to the south, and back. */
const square = [0, 0, 0, 1000, 0, 0, 1000, 0, 1000, 0, 0, 1000];

describe('a route', () => {
  it('goes round and round when it is closed', () => {
    const route = createRoute(square, true);
    expect(route.length).toBeCloseTo(40);
    expect(route.at(5)).toMatchObject({ x: 5, z: 0 });
    expect(route.at(45)).toMatchObject({ x: 5, z: 0 });
    expect(route.at(-5)).toMatchObject({ x: 0, z: 5 });
  });

  it('looks where it goes', () => {
    const route = createRoute(square, true);
    expect(route.at(5).turn).toBeCloseTo(0);
    expect(route.at(15).turn).toBeCloseTo(-Math.PI / 2);
    // And takes the corner little by little
    const corner = Array.from({ length: 30 }, (_, step) => route.at(9 + step * 0.1).turn);
    const jumps = corner.slice(1).map((turn, index) => Math.abs(turn - (corner[index] ?? turn)));
    expect(Math.max(...jumps)).toBeLessThan(0.35);
  });

  it('stops at both ends when it is open', () => {
    const route = createRoute(square, false);
    expect(route.length).toBeCloseTo(30);
    expect(route.at(99)).toMatchObject({ x: 0, z: 10 });
    expect(route.at(-99)).toMatchObject({ x: 0, z: 0 });
  });
});
