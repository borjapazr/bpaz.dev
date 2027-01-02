import type { PlaceId } from './place-id.ts';

/** Buildings inside a place with a story of their own. */
export const landmarkIds = ['plexus', 'citexvi', 'teleco'] as const;
export type LandmarkId = (typeof landmarkIds)[number];

/** What an article is about, in one drawing. Its buoy carries it. */
export const emblems = ['lamp', 'graph', 'windows', 'hexagon', 'rack', 'cursor', 'drop'] as const;
export type Emblem = (typeof emblems)[number];

/** The buoys of the drawing, from the one next to the lighthouse: the first one is always the newest article. */
export const buoyPlaces = [1, 2, 3, 4, 5, 6] as const;
export type BuoyPlace = (typeof buoyPlaces)[number];

/** Anything on the map that a text can talk about. */
export type SpotId = PlaceId | LandmarkId | `buoy-${BuoyPlace}`;
