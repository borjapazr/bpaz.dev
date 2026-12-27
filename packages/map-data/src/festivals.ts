import type { FestivalId } from '@bpaz/contracts';

import type { CameraView, Views } from './view.ts';

const seen = (view: CameraView, onPhone = 1.7): Views => ({
  wide: view,
  tall: { ...view, distance: view.distance * onPhone },
});

/** From where each one is looked at. */
export const festivalsOnMap: Readonly<Record<FestivalId, Views>> = {
  carnival: seen({ x: 39.3, y: 5.3, z: 2.1, distance: 10.5, azimuth: -0.66, elevation: 0.3 }, 1.15),
  'san-juan': seen({ x: 35, y: 1.6, z: -81.5, distance: 18, azimuth: -1.25, elevation: 0.34 }),
  corn: seen({ x: 54.75, y: 6.2, z: -1.6, distance: 21, azimuth: -0.46, elevation: 0.26 }),
  'grape-harvest': seen({
    x: 66,
    y: 7.2,
    z: 30.9,
    distance: 15.5,
    azimuth: -0.36,
    elevation: 0.38,
  }),
  samain: seen({ x: 38.9, y: 5.1, z: 1.3, distance: 10.5, azimuth: -0.62, elevation: 0.3 }, 1.15),
  magosto: seen({ x: 39.7, y: 5.1, z: 2.3, distance: 8, azimuth: -0.95, elevation: 0.3 }, 1.15),
  christmas: seen({ x: -11.5, y: 6.4, z: 49.5, distance: 33, azimuth: -0.98, elevation: 0.2 }),
};

/**
 * Where the masks run: in front of the square, where neither Borja nor Copita are, and between the
 * bench and the wall. A closed loop.
 */
export const carnivalWay = {
  height: 4.6,
  path: [
    [37.3, 2.35],
    [38.3, 1.98],
    [39.6, 1.92],
    [40.8, 2.15],
    [41.6, 2.7],
    [41.4, 3.3],
    [40.2, 3.45],
    [38.8, 3.42],
    [37.6, 3.2],
  ],
} as const satisfies { height: number; path: readonly (readonly [number, number])[] };

/** The bonfires of each night: where they are and how big. */
export const fires = {
  'san-juan': [
    [35, 0.86, -81.5, 0.95],
    [33.5, 0.43, -84, 0.66],
    [36.5, 1.33, -79, 0.7],
  ],
  magosto: [[39.6, 4.6, 2.55, 0.6]],
} as const satisfies Record<string, readonly (readonly [number, number, number, number])[]>;

/** Round the square, away from the run of Copita: place, turn and size. */
export const pumpkins: readonly (readonly [x: number, z: number, turn: number, size: number])[] = [
  [38.15, 1.75, -0.15, 1.5],
  [40.3, 1.7, 0.3, 1.15],
  [37.35, 2.9, -0.4, 1.3],
  [41.45, 2.8, 0.4, 1.45],
  [36.5, -2.75, -0.5, 1.25],
  [42.1, -1.75, 0.5, 1.3],
];
