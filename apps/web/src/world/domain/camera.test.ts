import { overview, placesOnMap } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { cameraPosition, flyBetween, keepInside, limits, turnTowards } from './camera.ts';

const home = overview.wide;
const vigo = placesOnMap.vigo.wide;

describe('the camera', () => {
  it('stands at its distance from what it looks at', () => {
    const position = cameraPosition(home);
    const distance = Math.hypot(position.x - home.x, position.y - home.y, position.z - home.z);
    expect(distance).toBeCloseTo(home.distance);
  });

  it('starts and ends a flight exactly where it should', () => {
    expect(flyBetween(home, vigo, 0).distance).toBeCloseTo(home.distance);
    expect(flyBetween(home, vigo, 0).x).toBeCloseTo(home.x);
    const end = flyBetween(home, vigo, 1);
    expect(end.x).toBeCloseTo(vigo.x);
    expect(end.distance).toBeCloseTo(vigo.distance);
  });

  it('climbs in the middle of a long flight', () => {
    const from = placesOnMap.coruna.wide;
    expect(flyBetween(from, vigo, 0.5).distance).toBeGreaterThan(
      Math.max(from.distance, vigo.distance),
    );
  });

  it('turns by the short side', () => {
    expect(turnTowards(3, -3)).toBeCloseTo(Math.PI * 2 - 6);
  });

  it('never goes under the ground or off the map', () => {
    const lost = keepInside({ ...home, x: 900, elevation: -1, distance: 1 });
    expect(lost).toMatchObject({
      x: limits.east[1],
      elevation: limits.elevation[0],
      distance: limits.distance[0],
    });
  });

  it('has every place inside its own limits', () => {
    for (const { wide, tall } of Object.values(placesOnMap)) {
      expect(keepInside(wide)).toMatchObject({ x: wide.x, z: wide.z, distance: wide.distance });
      expect(keepInside(tall).x).toBe(tall.x);
    }
  });
});
