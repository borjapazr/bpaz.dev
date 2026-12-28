import { placeIds } from '@bpaz/contracts';
import { placesOnMap } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { mainSpot, nearestPlace, outlineOf, spotAt } from './nearest-place.ts';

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
    ['the town of Arteixo', -28.4, -10.6, 'arteixo'],
    ['the cube of Inditex', -24.6, -39, 'inditex'],
    ['where he worked first', 15.4, 77.4, 'gradiant'],
    ['a village house', 60.8, -12.1, 'frades'],
  ] as const)('opens a place from any of its parts: %s', (_, x, z, place) => {
    expect(nearestPlace(x, z)).toBe(place);
  });

  it('opens a network, and not a card, at each stone over the ría', () => {
    expect(spotAt(-22.9, 33.4)).toMatchObject({ network: 'github' });
    expect(spotAt(-18.2, 32.5)).toMatchObject({ network: 'linkedin' });
    expect(spotAt(-13.6, 32.2)).toMatchObject({ network: 'x' });
  });

  it('opens nothing at his name on the hill: those stones are for pushing', () => {
    expect(nearestPlace(-5.7, -56.9)).toBeNull();
  });

  it('opens nothing in the middle of the sea', () => {
    expect(nearestPlace(-120, 0)).toBeNull();
  });
});

describe('a place that has several parts', () => {
  it('is only one thing, from wherever it is pointed at', () => {
    const [front, back] = [spotAt(-13, -27), spotAt(-24.6, -39)];
    expect(front).not.toBeNull();
    expect(back).toBe(front);
  });

  it('is surrounded by one line that leaves none of them out', () => {
    const spot = mainSpot('inditex');
    const line = outlineOf(spot, 128);
    expect(line).toHaveLength(128);
    for (const { x, z, reach } of [spot, ...(spot.also ?? [])]) {
      const nearest = Math.min(...line.map((point) => Math.hypot(point.x - x, point.z - z)));
      expect(nearest).toBeGreaterThan(reach * 0.96);
    }
  });
});
