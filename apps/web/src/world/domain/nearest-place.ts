import { type PlaceId, placeIds } from '@bpaz/contracts';
import { type NetworkId, networksOnMap, placesOnMap } from '@bpaz/map-data';

/** A round piece of the map. */
export interface Round {
  readonly x: number;
  readonly z: number;
  readonly reach: number;
}

/** The one that belongs to a place. */
export interface Spot extends Round {
  readonly place: PlaceId;
}

/** A stone with the sign of a network: it does not open a card, but the network. */
export interface Door extends Round {
  readonly network: NetworkId;
}

export function mainSpot(place: PlaceId): Spot {
  const { wide, reach } = placesOnMap[place];
  return { place, x: wide.x, z: wide.z, reach };
}

/** What each place is about, and what else is part of it: pressing the barn opens the farm. */
const spots: (Spot | Door)[] = placeIds.map(mainSpot);
const doors: readonly NetworkId[] = ['github', 'linkedin', 'x'];
for (const network of doors) spots.push({ network, ...networksOnMap[network] });
for (const place of placeIds) {
  for (const [x, z, reach] of placesOnMap[place].also ?? []) spots.push({ place, x, z, reach });
}

/**
 * Which place somebody means when they press a point of the map. Small places inside big ones win:
 * pressing the hórreo opens the hórreo, not Frades.
 */
export function spotAt(x: number, z: number): Spot | Door | null {
  let best: Spot | Door | null = null;
  for (const spot of spots) {
    if (Math.hypot(spot.x - x, spot.z - z) > spot.reach) continue;
    if (best === null || spot.reach < best.reach) best = spot;
  }
  return best;
}

export function nearestPlace(x: number, z: number): PlaceId | null {
  const spot = spotAt(x, z);
  return spot && 'place' in spot ? spot.place : null;
}
