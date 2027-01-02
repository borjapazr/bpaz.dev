import {
  buoysFromLand,
  buoysOnMap,
  type CameraView,
  fieldOfView,
  onSheet,
  overview,
  placesOnMap,
  sheetView,
} from '@bpaz/map-data';
import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { cameraPosition } from '../../domain/camera.ts';

type Afloat = (typeof buoysOnMap)[number];

/** With less room the camera goes back, and things come nearer to each other. */
const backwards = [1, 1.35, 1.8];

function lookFrom(view: CameraView): PerspectiveCamera {
  const camera = new PerspectiveCamera(fieldOfView, 1, 1, 3000);
  const { x, y, z } = cameraPosition(view);
  camera.position.set(x, y, z);
  camera.lookAt(view.x, view.y, view.z);
  camera.updateMatrixWorld();
  return camera;
}

/** What a buoy takes on the screen with its sign, from the water up. */
function roomOf(camera: PerspectiveCamera, { x, z }: Afloat) {
  const aside = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(1.5);
  const corners = [-1, 1].flatMap((side) =>
    [0, 5].map((up) => new Vector3(x + aside.x * side, up, z + aside.z * side).project(camera)),
  );
  const [across, up] = [corners.map((corner) => corner.x), corners.map((corner) => corner.y)];
  return {
    left: Math.min(...across),
    right: Math.max(...across),
    low: Math.min(...up),
    high: Math.max(...up),
  };
}

/** Their corners have only air: two of them may touch there, and nothing is hidden. */
const air = 0.05;

function isBehindAnother(camera: PerspectiveCamera, one: Afloat, other: Afloat): boolean {
  const [a, b] = [roomOf(camera, one), roomOf(camera, other)];
  const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const up = Math.min(a.high, b.high) - Math.max(a.low, b.low);
  const [own, its] = [a, b].map(({ left, right, low, high }) => (right - left) * (high - low));
  return across > 0 && up > 0 && across * up > air * Math.min(own ?? 0, its ?? 0);
}

const hidden = (view: CameraView): readonly string[] => {
  const camera = lookFrom(view);
  return buoysOnMap.flatMap((one, index) =>
    buoysOnMap
      .slice(index + 1)
      .filter((other) => isBehindAnother(camera, one, other))
      .map((other) => `${one.emblem} and ${other.emblem}`),
  );
};

describe('the buoys from where the sea is looked at (WEB-09)', () => {
  it.each([
    ['the lighthouse', placesOnMap.lighthouse],
    ['all of them, from land', buoysFromLand],
  ] as const)('%s: none of them is behind another', (_, { wide, tall }) => {
    const { distance, ...rest } = wide;
    const views = backwards.map((far) => Object.assign({ distance: distance * far }, rest));
    expect([...views, tall].flatMap(hidden)).toEqual([]);
  });

  it('the whole country: the newest ones are seen whole', () => {
    const camera = lookFrom(overview.wide);
    const [first, second, third] = buoysOnMap;
    expect(first && second && isBehindAnother(camera, first, second)).toBe(false);
    expect(second && third && isBehindAnother(camera, second, third)).toBe(false);
  });

  it('each one by itself: nobody is in front of it, nor behind', () => {
    const behind = buoysOnMap.flatMap((one) => {
      const view = { ...sheetView, x: one.x, y: 2.3, z: one.z, distance: 25, elevation: 0.2 };
      const camera = lookFrom(view);
      return buoysOnMap
        .filter((other) => other !== one && isBehindAnother(camera, one, other))
        .map((other) => `${one.emblem} and ${other.emblem}`);
    });
    expect(behind).toEqual([]);
  });

  it.each([
    ['on the map', ({ x, z }: Afloat) => ({ x, y: z })],
    ['in the drawing', (buoy: Afloat) => onSheet(buoy)],
  ] as const)('%s they are not in a line: the sea does not put anything in order', (_, place) => {
    const places = buoysOnMap.map(place);
    const bends = places.slice(2).map((third, index) => {
      const [first, second] = [places[index] ?? third, places[index + 1] ?? third];
      const [across, up] = [third.x - first.x, third.y - first.y];
      const aside = across * (second.y - first.y) - up * (second.x - first.x);
      // How far the middle one is from the line of the other two, for each metre between them
      return Math.abs(aside) / (across ** 2 + up ** 2);
    });
    expect(Math.min(...bends)).toBeGreaterThan(0.09);
  });
});
