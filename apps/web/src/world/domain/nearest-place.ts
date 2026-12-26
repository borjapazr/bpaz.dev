import { type PlaceId, placeIds } from '@bpaz/contracts';
import { placesOnMap } from '@bpaz/map-data';

/**
 * Which place somebody means when they press a point of the map. Small places inside big ones win:
 * pressing the hórreo opens the hórreo, not Frades.
 */
export function nearestPlace(x: number, z: number): PlaceId | null {
  let best: PlaceId | null = null;
  let bestReach = Number.POSITIVE_INFINITY;
  for (const id of placeIds) {
    const { wide, reach } = placesOnMap[id];
    if (Math.hypot(wide.x - x, wide.z - z) > reach || reach >= bestReach) continue;
    best = id;
    bestReach = reach;
  }
  return best;
}
