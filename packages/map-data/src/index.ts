import type { Emblem, LandmarkId, PlaceId, SecretId } from '@bpaz/contracts';

import type { CameraView, PointOnMap, Views } from './view.ts';

export { coastline } from './coastline.ts';

/** The islet of the lighthouse, seen from above. The line of the coast is the one of the country, and it does not have it. */
export const lighthouseRock = { x: -55, z: 10.2, radius: 9 } as const;
export { carnivalWay, festivalsOnMap, fires, pumpkins } from './festivals.ts';
export {
  type BoatKind,
  boatKinds,
  type Circuit,
  circuits,
  type Offshore,
  offshore,
} from './offshore.ts';
export { onSheet, sheetReach, sheetSize, sheetView } from './sheet.ts';
export type { CameraView, PointOnMap, Views } from './view.ts';

export interface PlaceOnMap extends Views {
  /**
   * The middle of it on the ground. It is not where the camera looks, that may be a door: the line that goes round what is
   * pointed at goes round this, and its name is over it.
   */
  readonly at: readonly [x: number, z: number];
  /** From there to its edge, in model metres. Pressing the map inside of it opens the place. */
  readonly reach: number;
  /** Other parts of the map that belong to it, each with its own reach. The line goes round all of them at once. */
  readonly also?: readonly (readonly [x: number, z: number, reach: number])[];
  /** From how far it can be seen, if there is something behind the camera. */
  readonly farthest?: number;
}

/** One unit is about a model metre. `x` grows to the east and `z` to the south. */
export const fieldOfView = 30;

export const overview: Views = {
  wide: { x: 0, y: 10, z: 10, distance: 201, azimuth: -0.54, elevation: 0.185 },
  tall: { x: 6, y: 0, z: -7.5, distance: 486.19, azimuth: -0.14, elevation: 1.02 },
};

/** Where the map begins on a phone, once it is there: the square of Frades, with its fountain and with him saying hello. */
export const welcome: CameraView = {
  x: 37.5,
  y: 5.4,
  z: -1.9,
  distance: 18,
  azimuth: -0.2,
  elevation: 0.33,
};

export const placesOnMap: Readonly<Record<PlaceId, PlaceOnMap>> = {
  borja: {
    at: [37, 0],
    reach: 4.5,
    // The roof of the tavern
    farthest: 7.6,
    wide: { x: 37, y: 5.2, z: 0, distance: 5.4, azimuth: -0.3, elevation: 0.17 },
    tall: { x: 37.15, y: 5.15, z: 0.2, distance: 8.6, azimuth: -0.3, elevation: 0.2 },
  },
  lighthouse: {
    at: [-54.8, 9.6],
    reach: 8.6,
    wide: { x: -49.2, y: 6.5, z: 6.3, distance: 32, azimuth: 0.56, elevation: 0.13 },
    tall: { x: -54, y: 4.6, z: -0.1, distance: 84.1, azimuth: 0.5, elevation: 0.24 },
  },
  harbour: {
    at: [-38.8, 11.2],
    reach: 5.2,
    wide: { x: -38.5, y: 1.3, z: 9.75, distance: 18, azimuth: -0.4, elevation: 0.22 },
    tall: { x: -38.5, y: 1.3, z: 9.75, distance: 26.1, azimuth: -0.4, elevation: 0.22 },
  },
  frades: {
    at: [43, -8.5],
    reach: 9.5,
    also: [[60.5, -14, 9]],
    wide: { x: 45.9, y: 7.8, z: -7.5, distance: 39.5, azimuth: -0.31, elevation: 0.4 },
    tall: { x: 44.4, y: 5.3, z: -16, distance: 76, azimuth: -0.36, elevation: 0.42 },
  },
  house: {
    at: [45.2, -11.6],
    reach: 3.9,
    wide: { x: 45, y: 5.75, z: -10.9, distance: 12.8, azimuth: 0.06, elevation: 0.24 },
    tall: { x: 45, y: 5.75, z: -10.9, distance: 26, azimuth: 0.06, elevation: 0.24 },
  },
  hairdressers: {
    at: [39, -25],
    reach: 5,
    wide: { x: 39.5, y: 5.55, z: -23.4, distance: 9, azimuth: -0.46, elevation: 0.17 },
    tall: { x: 39.5, y: 5.6, z: -23.4, distance: 15, azimuth: -0.46, elevation: 0.18 },
  },
  farm: {
    at: [39, -14.5],
    reach: 4.9,
    also: [[50, -12.9, 4.1]],
    wide: { x: 39, y: 5.5, z: -12.7, distance: 12, azimuth: -0.12, elevation: 0.3 },
    tall: { x: 39, y: 5.7, z: -12.9, distance: 24, azimuth: -0.12, elevation: 0.34 },
  },
  horreo: {
    at: [66.1, -12.8],
    reach: 3,
    wide: { x: 66.1, y: 5.7, z: -12.8, distance: 9.6, azimuth: -0.52, elevation: 0.2 },
    tall: { x: 66.1, y: 5.7, z: -12.8, distance: 13.92, azimuth: -0.52, elevation: 0.2 },
  },
  cornfield: {
    at: [54.75, -1.6],
    reach: 6,
    wide: { x: 54.75, y: 5.51, z: -1.6, distance: 20, azimuth: -0.46, elevation: 0.32 },
    tall: { x: 54.75, y: 5.51, z: -1.6, distance: 29, azimuth: -0.46, elevation: 0.32 },
  },
  meadow: {
    at: [63.8, -2.2],
    reach: 6.5,
    wide: { x: 63.8, y: 4.8, z: -2.2, distance: 15, azimuth: -0.2, elevation: 0.4 },
    tall: { x: 63.5, y: 5, z: -2, distance: 30, azimuth: -0.35, elevation: 0.36 },
  },
  brother: {
    at: [32.8, -6.9],
    reach: 3.6,
    wide: { x: 32.8, y: 5.3, z: -6.9, distance: 10.5, azimuth: 0.3, elevation: 0.28 },
    tall: { x: 32.8, y: 5.3, z: -6.9, distance: 16, azimuth: 0.3, elevation: 0.3 },
  },
  'bus-stop': {
    at: [71.1, -17.6],
    reach: 2.7,
    wide: { x: 70.4, y: 5.7, z: -18.2, distance: 10, azimuth: 1.16, elevation: 0.24 },
    tall: { x: 70.4, y: 5.7, z: -18.2, distance: 17, azimuth: 1.16, elevation: 0.28 },
  },
  mill: {
    at: [51.6, 6.8],
    reach: 3.7,
    wide: { x: 50.4, y: 4.2, z: 7, distance: 12.5, azimuth: 0.12, elevation: 0.7 },
    tall: { x: 51.5, y: 4.6, z: 7.6, distance: 21, azimuth: 0.1, elevation: 0.66 },
  },
  fiesta: {
    at: [80.3, -28],
    reach: 8.6,
    also: [[80.3, -21, 8.6]],
    wide: { x: 78.7, y: 6.5, z: -25.6, distance: 25, azimuth: -0.44, elevation: 0.3 },
    tall: { x: 80, y: 9.2, z: -25.6, distance: 46, azimuth: -0.44, elevation: 0.3 },
  },
  ordes: {
    at: [18, -18.5],
    reach: 12.5,
    // The cathedral
    farthest: 38,
    wide: { x: 15.75, y: 5.79, z: -19.18, distance: 31, azimuth: -0.42, elevation: 0.36 },
    tall: { x: 15.75, y: 5.79, z: -19.18, distance: 44.95, azimuth: -0.42, elevation: 0.36 },
  },
  alameda: {
    at: [13, -13.6],
    reach: 5,
    wide: { x: 13, y: 5.5, z: -14.2, distance: 14, azimuth: 0.2, elevation: 0.36 },
    tall: { x: 13, y: 5.5, z: -14.2, distance: 23, azimuth: 0.2, elevation: 0.4 },
  },
  murals: {
    at: [17.2, -27],
    reach: 3.6,
    also: [[11.6, -25.8, 4.2]],
    wide: { x: 16, y: 6.8, z: -26, distance: 16, azimuth: 0.55, elevation: 0.26 },
    tall: { x: 17, y: 6.8, z: -26.4, distance: 26, azimuth: 0.4, elevation: 0.28 },
  },
  workshop: {
    at: [23.4, -9.3],
    reach: 3.4,
    wide: { x: 23.32, y: 5.47, z: -8.88, distance: 11.5, azimuth: -0.32, elevation: 0.17 },
    tall: { x: 23.32, y: 5.47, z: -8.88, distance: 16.68, azimuth: -0.32, elevation: 0.17 },
  },
  greens: {
    at: [17.8, 2.3],
    reach: 3,
    // The roof of the workshop
    farthest: 9,
    wide: { x: 17.8, y: 5.05, z: 2.3, distance: 5.8, azimuth: -1, elevation: 0.26 },
    tall: { x: 17.7, y: 5, z: 2.33, distance: 9, azimuth: -1, elevation: 0.27 },
  },
  lp45: {
    at: [27, -20.3],
    reach: 3.5,
    wide: { x: 26.13, y: 6.01, z: -20.34, distance: 9.8, azimuth: 0.36, elevation: 0.33 },
    tall: { x: 26.13, y: 6.01, z: -20.34, distance: 23.2, azimuth: 0.36, elevation: 0.33 },
  },
  santiago: {
    at: [3.4, 10.4],
    reach: 14,
    wide: { x: 3.4, y: 6.7, z: 10.4, distance: 34, azimuth: -0.3, elevation: 0.3 },
    tall: { x: 3.4, y: 6.7, z: 10.4, distance: 52, azimuth: -0.3, elevation: 0.33 },
  },
  plexus: {
    at: [28, 7],
    reach: 5.6,
    also: [[32.8, 8.6, 5.6]],
    wide: { x: 27, y: 6.4, z: 6.6, distance: 19, azimuth: -0.3, elevation: 0.22 },
    tall: { x: 27, y: 6.4, z: 6.6, distance: 36, azimuth: -0.3, elevation: 0.26 },
  },
  inditex: {
    at: [-18.6, -31.6],
    reach: 12,
    also: [
      [-24.5, -38, 7],
      [-13, -27, 7],
    ],
    wide: { x: -18.6, y: 4.4, z: -31.6, distance: 33, azimuth: -0.86, elevation: 0.3 },
    tall: { x: -18.6, y: 4.4, z: -31.6, distance: 58, azimuth: -0.86, elevation: 0.4 },
  },
  arteixo: {
    at: [-28.4, -10.6],
    reach: 9,
    also: [[-31, -4, 7]],
    wide: { x: -28.4, y: 4.4, z: -10.6, distance: 28, azimuth: -0.5, elevation: 0.36 },
    tall: { x: -28.4, y: 4.4, z: -10.6, distance: 46, azimuth: -0.5, elevation: 0.42 },
  },
  coruna: {
    at: [36.4, -72.6],
    reach: 16,
    also: [[33, -57, 13]],
    wide: { x: 36.4, y: 3.4, z: -72.6, distance: 62, azimuth: 0.3, elevation: 0.46 },
    tall: { x: 52, y: 12, z: -76, distance: 118, azimuth: 0.2, elevation: 0.36 },
  },
  tower: {
    at: [47.5, -88.3],
    reach: 5.5,
    wide: { x: 46, y: 10.8, z: -88.7, distance: 27, azimuth: -0.34, elevation: 0.2 },
    tall: { x: 46, y: 10.8, z: -88.7, distance: 44, azimuth: -0.34, elevation: 0.24 },
  },
  riazor: {
    at: [25, -60.5],
    reach: 7,
    wide: { x: 25, y: 4, z: -60.5, distance: 28, azimuth: 1.4, elevation: 0.45 },
    tall: { x: 25, y: 4, z: -60.5, distance: 48, azimuth: 1.4, elevation: 0.5 },
  },
  'san-anton': {
    at: [52, -61.4],
    reach: 4.5,
    wide: { x: 52, y: 2, z: -61.4, distance: 16, azimuth: 0, elevation: 0.4 },
    tall: { x: 52, y: 2, z: -61.4, distance: 30, azimuth: 0, elevation: 0.42 },
  },
  vigo: {
    at: [-12.5, 51.5],
    reach: 14.5,
    // The stadium
    also: [[-17.5, 62, 8.5]],
    // The square with its tree, the big wheel and the Dinoseto, and the city round them
    wide: { x: -11, y: 5, z: 52, distance: 33, azimuth: -1.6, elevation: 0.55 },
    tall: { x: -11, y: 5, z: 52, distance: 50, azimuth: -1.6, elevation: 0.58 },
  },
  cuvi: {
    at: [16.6, 64.3],
    reach: 7.5,
    wide: { x: 13.5, y: 11, z: 66.4, distance: 24, azimuth: -0.5, elevation: 0.4 },
    tall: { x: 13.5, y: 11, z: 66.4, distance: 42, azimuth: -0.5, elevation: 0.46 },
  },
  teleco: {
    at: [3.3, 68.6],
    reach: 8.4,
    // From its front door, with the stairs and who comes out of class
    wide: { x: 2.8, y: 10.9, z: 63.4, distance: 15.5, azimuth: 2.96, elevation: 0.24 },
    tall: { x: 2.8, y: 10.9, z: 63.4, distance: 27, azimuth: 2.96, elevation: 0.3 },
  },
  gradiant: {
    at: [13.9, 79.2],
    reach: 4.4,
    // Both ends of a long building
    also: [
      [10.8, 77.2, 4.4],
      [17, 81.2, 4.4],
    ],
    wide: { x: 14.6, y: 9.2, z: 77.6, distance: 17, azimuth: -0.4, elevation: 0.22 },
    tall: { x: 14.6, y: 9.2, z: 77.6, distance: 30, azimuth: -0.4, elevation: 0.28 },
  },
  rande: {
    at: [-1.6, 34],
    reach: 5.4,
    also: [
      [-1.8, 30.5, 5],
      [-1.4, 37.8, 5.6],
    ],
    wide: { x: -2.4, y: 5.6, z: 34, distance: 31, azimuth: 1.3, elevation: 0.26 },
    tall: { x: -2.4, y: 5.6, z: 34, distance: 50, azimuth: 1.3, elevation: 0.3 },
  },
  cies: {
    at: [-36, 49.4],
    reach: 8,
    wide: { x: -36, y: 3, z: 49.4, distance: 30, azimuth: -0.9, elevation: 0.26 },
    tall: { x: -36, y: 3, z: 49.4, distance: 52, azimuth: -0.9, elevation: 0.32 },
  },
  furancho: {
    at: [-9, 28.6],
    reach: 4.9,
    // The big wheel of Vigo
    farthest: 14,
    wide: { x: -9.6, y: 2.84, z: 28.64, distance: 10.4, azimuth: -0.3, elevation: 0.14 },
    tall: { x: -9.4, y: 3.2, z: 28.64, distance: 19, azimuth: -0.3, elevation: 0.14 },
  },
  hillfort: {
    at: [-29, 18.4],
    reach: 7,
    wide: { x: -29, y: 4.6, z: 18.4, distance: 20, azimuth: -1.05, elevation: 0.38 },
    tall: { x: -29, y: 4.6, z: 18.4, distance: 29, azimuth: -1.05, elevation: 0.38 },
  },
  terraces: {
    at: [66.6, 31],
    reach: 9,
    wide: { x: 66.6, y: 8.18, z: 31, distance: 27, azimuth: -0.72, elevation: 0.42 },
    tall: { x: 66.6, y: 8.18, z: 31, distance: 39.15, azimuth: -0.72, elevation: 0.42 },
  },
  antenna: {
    at: [77.8, 42.9],
    reach: 6.2,
    wide: { x: 78.2, y: 18.7, z: 42.4, distance: 22, azimuth: -0.24, elevation: -0.06 },
    tall: { x: 78.2, y: 18.7, z: 42.4, distance: 43.06, azimuth: 0.2, elevation: -0.06 },
  },
  'mr-mars': {
    at: [78.7, 49.9],
    reach: 3.5,
    wide: { x: 79.5, y: 14.72, z: 48.3, distance: 8.4, azimuth: -0.86, elevation: 0.15 },
    tall: { x: 79.5, y: 14.72, z: 48.3, distance: 20.3, azimuth: -0.86, elevation: 0.15 },
  },
};

/** Buildings with a story of their own, at the height where the eye goes. */
export const landmarks: Readonly<Record<LandmarkId, PointOnMap>> = {
  plexus: { x: 26.9, y: 5.8, z: 7.2 },
  citexvi: { x: 15.4, y: 9.4, z: 77.4 },
  teleco: { x: 3.1, y: 11.4, z: 68 },
};

/** Three stones over the ría. Each one is a door to somewhere else. */
export const networksOnMap = {
  github: { x: -24.4, z: 33.4, reach: 2.1 },
  linkedin: { x: -19.8, z: 32.75, reach: 2.1 },
  x: { x: -15.3, z: 32.8, reach: 2.1 },
} as const;
export type NetworkId = keyof typeof networksOnMap;

/**
 * Where the buoys float, from the newest article to the oldest: each one is farther from the lighthouse than the one before
 * it, on the map and also in the drawing of the website, that sees them from one side. And the sign that each one has in
 * that drawing and in its picture: on the map every article brings its own. With a new article the signs move one place,
 * and the drawing is made again: see `docs/contributing/articles.md`. The last ones wait for an article. None of them is
 * behind another from where the sea is looked at, and they are not in a line: nobody puts the sea in order. Both things
 * have their test, `scene/life/buoys-in-sight.test.ts`.
 */
export const buoysOnMap: readonly (PointOnMap & { readonly emblem: Emblem })[] = [
  { emblem: 'drop', x: -53.01, y: 2.2, z: -4.71 },
  { emblem: 'lamp', x: -53, y: 2.2, z: -17 },
  { emblem: 'windows', x: -66, y: 2.2, z: -20 },
  { emblem: 'graph', x: -65, y: 2.2, z: -34 },
  { emblem: 'hexagon', x: -79, y: 2.2, z: -34 },
  { emblem: 'rack', x: -74, y: 2.2, z: -61 },
];

/** All of them at once, with the lighthouse that they go away from. */
export const buoysFromLand: Views = {
  wide: { x: -56, y: 1, z: -27, distance: 74, azimuth: -0.62, elevation: 0.3 },
  tall: { x: -58, y: 1, z: -22, distance: 132, azimuth: -0.3, elevation: 0.62 },
};

/** Open sea, for when he has written more than six articles, farther and farther away too. No boat comes through here. */
export const fartherBuoys: readonly PointOnMap[] = [
  { x: -61, y: 2.2, z: -66 },
  { x: -96, y: 2.2, z: -57 },
  { x: -86, y: 2.2, z: -65 },
  { x: -100, y: 2.2, z: -66 },
  { x: -109, y: 2.2, z: -64 },
  { x: -79, y: 2.2, z: -81 },
];

/** Corners of the picture of the ground, seen from above. */
export const groundArea = { west: -62, east: 98, north: -112, south: 104 } as const;
/** The sea around it, a bit wider: the lighthouse is almost on the edge of the ground. */
export const shoreArea = { west: -82, east: 98, north: -126, south: 112 } as const;
export const beyondArea = { west: -90, east: 620, north: -150, south: 620 } as const;

/** Where Copita runs: round the fountain, past the trees and back to Borja. A closed loop. */
export const copitaRun = {
  height: 4.61,
  path: [
    [37.3, 0.95],
    [35.3, 0.35],
    [34.3, -2.1],
    [33.4, -3.3],
    [34.1, -4.4],
    [35.3, -4.8],
    [36.7, -5],
    [38.7, -4.9],
    [40.8, -3.7],
    [41, -1.7],
    [39.7, -0.75],
    [38.4, -0.5],
  ],
} as const satisfies { height: number; path: readonly (readonly [number, number])[] };

/** The walk of Borja round the fountain, from his place and back. It never touches bench or lamp post. */
export const borjaWalk: readonly (readonly [x: number, z: number])[] = [
  [36.6, 0.1],
  [35.75, -1.3],
  [35.6, -3.2],
  [36.6, -4.7],
  [38.3, -5.2],
  [40, -4.95],
  [41.1, -3.7],
  [41.35, -2.2],
  [40.7, -0.7],
  [39.4, 0.15],
  [37.9, 0.45],
];

/** The guided visit talks about more than one thing in some places, and all of them have to be seen. */
export const visitViews: Partial<Readonly<Record<PlaceId, Views>>> = {
  // The square with Borja and Copita, the house and the cows
  frades: {
    wide: { x: 50.5, y: 5, z: -8.5, distance: 52, azimuth: -0.31, elevation: 0.42 },
    tall: { x: 45, y: 5.2, z: -10.5, distance: 72, azimuth: -0.42, elevation: 0.42 },
  },
  // The cathedral and Plexus
  santiago: {
    wide: { x: 12, y: 6, z: 9, distance: 41, azimuth: 0.1, elevation: 0.38 },
    tall: { x: 18.6, y: 6, z: 9, distance: 80, azimuth: 0.12, elevation: 0.5 },
  },
};

/** A view for the wide screens, and the same from farther for the tall ones. */
const both = (view: CameraView, farther: number): Views => ({
  wide: view,
  tall: { ...view, distance: view.distance * farther },
});

/** From where each secret is seen, for who asks to be taken there. */
export const secretViews: Readonly<Record<SecretId, Views>> = {
  letters: both({ x: -4, y: 11, z: -55, distance: 36, azimuth: -0.2, elevation: 0.16 }, 2.1),
  copita: both({ x: 37, y: 4.9, z: 0.4, distance: 6.4, azimuth: -0.3, elevation: 0.3 }, 1.1),
  mauro: both({ x: 32.8, y: 5.2, z: -6.9, distance: 9.4, azimuth: 0.3, elevation: 0.3 }, 1.45),
  bikes: both({ x: -22.4, y: 4.6, z: 20.8, distance: 10.5, azimuth: 0.35, elevation: 0.3 }, 1.5),
  'two-magpies': both(
    { x: -51.5, y: 4.3, z: 7.6, distance: 6.5, azimuth: 0.7, elevation: 0.24 },
    1.3,
  ),
  // There is a street of Vigo in front of the stone: from farther, it is seen over the roofs
  stone: {
    wide: { x: -17.9, y: 2.4, z: 23.4, distance: 11, azimuth: 0.5, elevation: 0.24 },
    tall: { x: -18.2, y: 1.8, z: 23.4, distance: 17, azimuth: 0.5, elevation: 0.6 },
  },
  tractor: both({ x: 42.6, y: 4.9, z: -6.4, distance: 18, azimuth: -0.72, elevation: 0.24 }, 1.8),
  torc: {
    wide: { x: -27.4, y: 4.7, z: 18.9, distance: 13.5, azimuth: 1.7, elevation: 0.5 },
    tall: { x: -28, y: 4.9, z: 19, distance: 25, azimuth: 1.75, elevation: 0.62 },
  },
  granary: both({ x: 68.2, y: 7.4, z: -26.6, distance: 14.5, azimuth: 0.32, elevation: 0.34 }, 1.5),
  dinoseto: both({ x: -13.2, y: 4, z: 56, distance: 7, azimuth: -0.74, elevation: 0.3 }, 1.35),
  speedboat: both({ x: -32, y: 1, z: 39.6, distance: 15, azimuth: -2.05, elevation: 0.17 }, 1.6),
  // The coin, with the lighthouse behind
  galleon: both({ x: -31, y: 7.3, z: 26.2, distance: 5.6, azimuth: 1.02, elevation: 0.16 }, 1.5),
  // From farther, the sign of Arteixo is in front of the lens
  crane: both({ x: -43.7, y: 2.3, z: -5.5, distance: 6.4, azimuth: 0.72, elevation: 0.07 }, 1.12),
  whale: {
    wide: { x: -80, y: 1, z: 17, distance: 47, azimuth: -1, elevation: 0.17 },
    tall: { x: -79.5, y: 1, z: 17.5, distance: 60, azimuth: -1, elevation: 0.17 },
  },
  // From the open sea, with the lighthouse behind
  dolphins: both({ x: -74, y: 1.2, z: 15, distance: 17, azimuth: -1.2, elevation: 0.14 }, 1.6),
  octopus: both({ x: -71, y: 2, z: 16, distance: 32, azimuth: -0.9, elevation: 0.2 }, 1.6),
  nautilus: both({ x: -63.5, y: 1, z: 20, distance: 36, azimuth: -0.42, elevation: 0.2 }, 1.7),
  bottle: both({ x: -45.5, y: 0.2, z: -5, distance: 6, azimuth: -1.7, elevation: 0.3 }, 1.4),
  swords: both({ x: 32.8, y: 5.4, z: -6.8, distance: 8.6, azimuth: -0.05, elevation: 0.2 }, 1.5),
  saucer: both({ x: 64, y: 8, z: 1, distance: 25, azimuth: -0.4, elevation: 0.12 }, 1.7),
  // The moon is low, to the northeast, and the antenna is looking at it too
  moon: {
    wide: { x: 78.2, y: 18.7, z: 42.4, distance: 26, azimuth: -0.32, elevation: -0.04 },
    tall: { x: 82.6, y: 17, z: 44.6, distance: 44, azimuth: -0.47, elevation: -0.03 },
  },
  lights: both({ x: -46.5, y: 2.5, z: 5.6, distance: 21, azimuth: 0.3, elevation: 0.2 }, 1.7),
  trasno: both({ x: 48, y: 5.6, z: -9, distance: 9, azimuth: -0.3, elevation: 0.3 }, 1.5),
  konami: overview,
};
