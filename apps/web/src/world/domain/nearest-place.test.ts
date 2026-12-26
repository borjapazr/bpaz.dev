import { placeIds } from '@bpaz/contracts';
import { placesOnMap } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { nearestPlace } from './nearest-place.ts';

describe('pressing the map', () => {
  it('opens each place when its centre is pressed', () => {
    for (const id of placeIds) {
      const { x, z } = placesOnMap[id].wide;
      expect(nearestPlace(x, z)).toBe(id);
    }
  });

  it('opens nothing in the middle of the sea', () => {
    expect(nearestPlace(-120, 0)).toBeNull();
  });
});
