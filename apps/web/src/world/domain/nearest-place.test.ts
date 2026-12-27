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

  it.each([
    ['the Tower of Hercules', 47.4, -88.2, 'tower'],
    ['the stadium of A Coruña', 25, -60.5, 'riazor'],
    ['the bridge over the ría', -1, 29, 'rande'],
    ['Plexus', 27.1, 6.5, 'plexus'],
    ['the stadium of Vigo', -17.9, 63.6, 'vigo'],
    ['a village house', 60.8, -12.1, 'frades'],
  ] as const)('opens a place from any of its parts: %s', (_, x, z, place) => {
    expect(nearestPlace(x, z)).toBe(place);
  });

  it('opens nothing at his name on the hill: those stones are for pushing', () => {
    expect(nearestPlace(-5.7, -56.9)).toBeNull();
  });

  it('opens nothing in the middle of the sea', () => {
    expect(nearestPlace(-120, 0)).toBeNull();
  });
});
