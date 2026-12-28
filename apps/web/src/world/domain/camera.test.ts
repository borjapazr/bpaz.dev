import { overview, placesOnMap } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import {
  byTheShortWay,
  carryOn,
  stayOverGround,
  cameraPosition,
  fitPlace,
  fitTo,
  flipView,
  flyBetween,
  speedBetween,
  groundUnder,
  holdGround,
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

  it('does not stop to begin again when somebody presses another place on its way', () => {
    const step = 1 / 60;
    const at = (seconds: number) => flyBetween(home, vigo, seconds / 2);
    const here = at(1);
    const push = speedBetween(at(1 - step), here, step);
    const next = (seconds: number) =>
      carryOn(flyBetween(here, home, seconds / 2), push, seconds, seconds / 2);
    // The first step is as long as the one before, and not one that begins from nothing
    expect(next(step).x - here.x).toBeCloseTo(push.x * step, 1);
    // And it ends exactly where it has to
    expect(next(2)).toEqual(flyBetween(here, home, 1));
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

  it('lands where it is going, and has nothing left to turn', () => {
    const views = Object.values(placesOnMap).flatMap(({ wide, tall }) => [wide, tall]);
    for (const from of views) {
      for (const to of views) {
        const goal = byTheShortWay(from, to);
        expect(flyBetween(from, goal, 1).azimuth).toBeCloseTo(goal.azimuth, 9);
        expect(Math.abs(goal.azimuth - from.azimuth)).toBeLessThanOrEqual(Math.PI);
        expect(Math.sin(goal.azimuth)).toBeCloseTo(Math.sin(to.azimuth), 9);
      }
    }
  });

  it('never goes under the ground or off the map', () => {
    const lost = keepInside({ ...home, x: 900, elevation: -1, distance: 1 });
    expect(lost).toMatchObject({
      x: limits.east[1],
      elevation: limits.elevation[0],
      distance: limits.distance[0],
    });
  });

  it('can be moved from the general view without a jump', () => {
    for (const view of Object.values(overview)) expect(keepInside(view)).toEqual(view);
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

  it('steps back for a place too, but never so far that it is lost', () => {
    expect(fitPlace(vigo, 1.2, 1.15)).toEqual(vigo);
    const onATablet = fitPlace(vigo, 0.95, 1.15).distance / vigo.distance;
    expect(onATablet).toBeGreaterThan(1.1);
    expect(onATablet).toBeLessThan(1.15 / 0.95);
    expect(fitPlace(vigo, 0.3, 1.15).distance).toBe(vigo.distance * 2);
    expect(fitPlace(vigo, 0, 1.15)).toEqual(vigo);
  });
});

describe('the map under the finger (NAV-13)', () => {
  const views = [overview.tall, overview.wide, placesOnMap.vigo.tall, { ...vigo, azimuth: 2.4 }];

  it('finds in the middle what the camera looks at', () => {
    for (const view of views) {
      const { x, z } = groundUnder(view, { right: 0, up: 0 });
      expect(x).toBeCloseTo(view.x);
      expect(z).toBeCloseTo(view.z);
    }
  });

  it('finds to the right and ahead what is there', () => {
    const north = { ...overview.tall, azimuth: 0 };
    expect(groundUnder(north, { right: 0.1, up: 0 }).x).toBeGreaterThan(north.x);
    expect(groundUnder(north, { right: 0, up: 0.1 }).z).toBeLessThan(north.z);
  });

  it('keeps the same ground under it, wherever it goes', () => {
    for (const view of views) {
      const ground = groundUnder(view, { right: -0.1, up: -0.12 });
      const moved = holdGround(view, ground, { right: 0.07, up: 0.02 });
      const now = groundUnder(moved, { right: 0.07, up: 0.02 });
      expect(now.x).toBeCloseTo(ground.x, 6);
      expect(now.z).toBeCloseTo(ground.z, 6);
    }
  });

  it('does not run away at the horizon', () => {
    const { x, z } = groundUnder(vigo, { right: 0, up: 5 });
    expect(Number.isFinite(x + z)).toBe(true);
  });
});

const hill = (x: number, z: number) => Math.max(0, 14 - Math.hypot(x, z) * 0.7);

describe('the eye never goes under the ground (NAV-19)', () => {
  it('leaves alone who is already in the air', () => {
    const fine = { x: 40, y: 1, z: 0, distance: 20, azimuth: 0, elevation: 0.4 };
    expect(stayOverGround(fine, hill)).toBe(fine);
  });

  it.each([
    [0, 1, 0, 8, 0, 0.06],
    [12, 0.5, 0, 14, -Math.PI / 2, 0.06],
    [3, -2, 3, 6, 2.2, 0.1],
  ])('takes out who was inside a hill', (x, y, z, distance, azimuth, elevation) => {
    const view = stayOverGround({ x, y, z, distance, azimuth, elevation }, hill);
    const eye = cameraPosition(view);
    expect(eye.y).toBeGreaterThan(hill(eye.x, eye.z) + 0.5);
    expect(view.y).toBeGreaterThan(hill(x, z));
  });
});
