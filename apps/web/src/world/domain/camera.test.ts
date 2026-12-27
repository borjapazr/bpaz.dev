import { overview, placesOnMap } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import {
  cameraPosition,
  fitTo,
  flipView,
  flyBetween,
  isSameView,
  keepInside,
  limits,
  lookAt,
  turnTowards,
} from './camera.ts';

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

  it('knows when it is back in the general view', () => {
    expect(isSameView({ ...home, x: home.x + 1, azimuth: home.azimuth + 0.02 }, home)).toBe(true);
    expect(isSameView({ ...home, azimuth: home.azimuth + Math.PI * 2 }, home)).toBe(true);
    expect(isSameView({ ...home, distance: home.distance * 0.7 }, home)).toBe(false);
    expect(isSameView(vigo, home)).toBe(false);
  });

  it('looks from above with the north up, and comes back to the same place', () => {
    const map = flipView(vigo);
    expect(map).toMatchObject({ x: vigo.x, z: vigo.z, azimuth: 0 });
    expect(map.elevation).toBeGreaterThan(1.4);
    expect(map.distance).toBeGreaterThanOrEqual(90);
    expect(flipView(map).elevation).toBeLessThan(1);
  });

  it('goes to a point of the map near enough to see it, and not too near', () => {
    const point = { x: 10, y: 4, z: 20 };
    expect(lookAt(home, point)).toMatchObject({ ...point, distance: 72, azimuth: home.azimuth });
    expect(lookAt({ ...home, distance: 6 }, point).distance).toBe(34);
    expect(lookAt(flipView(home), point).elevation).toBeGreaterThan(1.3);
  });

  it('steps back when there is less room for the same view, and only then', () => {
    expect(fitTo(home, 1.6, 1.34)).toEqual(home);
    expect(fitTo(home, 1.34 / 1.2, 1.34).distance).toBeCloseTo(home.distance * 1.2);
    expect(fitTo(home, 0.1, 1.34).distance).toBe(limits.distance[1]);
    // A canvas that has no size yet
    expect(fitTo(home, 0, 1.34)).toEqual(home);
  });
});
