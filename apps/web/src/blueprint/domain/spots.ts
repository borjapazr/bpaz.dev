import { buoyPlaces, landmarkIds, placeIds, type SpotId } from '@bpaz/contracts';
import { buoysOnMap, landmarks, onSheet, placesOnMap, type PointOnMap } from '@bpaz/map-data';

import type { Point } from './sheet.ts';

/** Something on the drawing that a text talks about: where it is, and how close to look at it. */
export interface Spot {
  readonly id: SpotId;
  readonly at: Point;
  readonly zoom: number;
  /** The name of its close-up. The one of a buoy says which sign it has: with another order of them, it is another picture. */
  readonly picture: string;
}

/** Most places look well from here. Small ones ask to come closer, and big ones to step back. */
const usualZoom = 2.2;
const zoomOf: Partial<Record<SpotId, number>> = {
  inditex: 1.9,
  vigo: 1.6,
  santiago: 1.8,
  frades: 2.5,
  horreo: 3,
  'mr-mars': 2.8,
};
const buoyZoom = 2.7;
/** From here the square of Frades has Plexus right in front. A bit to the side there are its houses. */
const besides: Partial<Record<SpotId, PointOnMap>> = { frades: { x: 50, y: 5.8, z: -13 } };

const spots: Readonly<Record<string, Spot>> = Object.fromEntries(
  [
    ...placeIds.map((id) => ({
      id,
      at: onSheet(besides[id] ?? placesOnMap[id].wide),
      zoom: zoomOf[id],
      picture: id,
    })),
    ...landmarkIds.map((id) => ({ id, at: onSheet(landmarks[id]), zoom: zoomOf[id], picture: id })),
    ...buoyPlaces.flatMap((place) => {
      const buoy = buoysOnMap[place - 1];
      const id = `buoy-${place}` as const;
      return buoy
        ? [{ id, at: onSheet(buoy), zoom: buoyZoom, picture: `${id}-${buoy.emblem}` }]
        : [];
    }),
  ].map(({ id, at, zoom, picture }) => [id, { id, at, zoom: zoom ?? usualZoom, picture }]),
);

export function spotOf(id: string | undefined): Spot | null {
  return (id && spots[id]) || null;
}

/** Where each buoy floats, from the newest article. The light goes from one to the next when a page is about all of them. */
export const buoysOnSheet: readonly Point[] = buoyPlaces.flatMap(
  (place) => spotOf(`buoy-${place}`)?.at ?? [],
);

/** What has a picture of its own, taken closer: the ones that some text talks about. */
export const closeUps: readonly SpotId[] = [
  'lighthouse',
  'inditex',
  'plexus',
  'citexvi',
  'teleco',
  'frades',
  'hillfort',
  'horreo',
  'mr-mars',
  'antenna',
  ...buoyPlaces.map((place) => `buoy-${place}` as const),
];

export interface Square extends Point {
  readonly side: number;
}

/** The part of the sheet that a close-up shows: what the light opens, and a little more. */
export function frameOf({ at, zoom }: Pick<Spot, 'at' | 'zoom'>): Square {
  const side = 530 / zoom;
  return { x: at.x - side / 2, y: at.y - side / 2, side };
}
