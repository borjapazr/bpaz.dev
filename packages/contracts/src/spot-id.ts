import type { PlaceId } from './place-id.ts';

/** Buildings inside a place with a story of their own. */
export const landmarkIds = ['plexus', 'citexvi', 'teleco'] as const;
export type LandmarkId = (typeof landmarkIds)[number];

/** What an article is about, in one drawing. Its buoy carries it. */
export const emblems = ['lamp', 'graph', 'windows', 'hexagon', 'rack', 'cursor'] as const;
export type Emblem = (typeof emblems)[number];

/** Anything on the map that a text can talk about. */
export type SpotId = PlaceId | LandmarkId | `buoy-${Emblem}`;
