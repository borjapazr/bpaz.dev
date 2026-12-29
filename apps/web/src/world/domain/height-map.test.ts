import { describe, expect, it } from 'vitest';

import { createHeightMap } from './height-map.ts';

const area = { west: -20, east: 20, north: -20, south: 20 };

/** A flat roof of ten by ten, six metres high, in the middle. */
function withRoof() {
  const map = createHeightMap(area);
  const [a, b, c, d] = [
    { x: -5, y: 6, z: -5 },
    { x: 5, y: 6, z: -5 },
    { x: 5, y: 6, z: 5 },
    { x: -5, y: 6, z: 5 },
  ];
  map.cover(a, b, c);
  map.cover(a, c, d);
  return map;
}

describe('the heights of the map', () => {
  it('knows the top of what there is, and the sea where there is nothing', () => {
    const map = withRoof();
    expect(map.at(0, 0)).toBeCloseTo(6);
    expect(map.at(-4, 3)).toBeCloseTo(6);
    expect(map.at(12, 12)).toBe(0);
    expect(map.at(900, 900)).toBe(0);
  });

  it('knows the houses without the poles and the wires that are on them', () => {
    const map = withRoof();
    const pole = { x: 12.1, y: 9, z: 12.1 };
    map.cover(pole, pole, pole);
    const bulk = map.bulk();
    expect(map.at(12.1, 12.1)).toBe(9);
    expect(bulk(12.1, 12.1)).toBe(0);
    expect(bulk(0, 0)).toBeCloseTo(6);
    expect(bulk(-4.4, 4.4)).toBeCloseTo(6);
    expect(bulk(900, 0)).toBe(0);
  });

  it('knows where a tree is, however small it is', () => {
    const map = createHeightMap(area);
    map.stand({ x: 8.3, y: 3, z: -7.9 }, 0.5);
    for (const [x, z] of [
      [8.3, -7.9],
      [8.7, -7.9],
      [8.3, -8.3],
    ] as const) {
      expect(map.at(x, z)).toBe(3);
    }
    expect(map.at(10.5, -7.9)).toBe(0);
  });

  it('has no steps for whoever falls on it', () => {
    const map = createHeightMap(area);
    const [a, b, c, d] = [
      { x: -10, y: 0, z: -10 },
      { x: 10, y: 10, z: -10 },
      { x: 10, y: 10, z: 10 },
      { x: -10, y: 0, z: 10 },
    ];
    map.cover(a, b, c);
    map.cover(a, c, d);
    for (let x = -6; x < 6; x += 0.1) {
      const climb = map.smoothAt(x + 0.1, 0.3) - map.smoothAt(x, 0.3);
      expect(climb).toBeGreaterThanOrEqual(0);
      expect(climb).toBeLessThan(0.1);
      expect(Math.abs(map.smoothAt(x, 0.3) - (5 + x / 2))).toBeLessThan(0.4);
    }
  });

  it('keeps the highest of what is in the same place', () => {
    const map = withRoof();
    map.cover({ x: 0, y: 2, z: 0 }, { x: 4, y: 2, z: 0 }, { x: 0, y: 2, z: 4 });
    map.cover({ x: 0, y: 9, z: 0 }, { x: 0.1, y: 9, z: 0 }, { x: 0, y: 9, z: 0.1 });
    expect(map.at(0, 0)).toBe(9);
    expect(map.at(2, 1)).toBeCloseTo(6);
  });

  it('finds what somebody is looking at, in front of what is behind it', () => {
    const map = withRoof();
    const slope = Math.SQRT1_2;
    const roof = map.hit({ x: 0, y: 46, z: 40 }, { x: 0, y: -slope, z: -slope });
    expect(roof?.y).toBeCloseTo(6, 0);
    expect(roof?.z).toBeCloseTo(0, 0);
    // From very low the house hides what is behind
    const wall = map.hit({ x: 0, y: 3, z: 18 }, { x: 0, y: 0, z: -1 });
    expect(wall?.z).toBeCloseTo(5, 0);
  });

  it('finds nothing in the sky', () => {
    expect(withRoof().hit({ x: 0, y: 60, z: 0 }, { x: 0, y: 0.1, z: -1 })).toBeNull();
    expect(withRoof().hit({ x: 0, y: 5, z: 18 }, { x: 0, y: 0.7, z: 0.7 })).toBeNull();
  });
});
