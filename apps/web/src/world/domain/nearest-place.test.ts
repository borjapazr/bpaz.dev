import { placeIds } from '@bpaz/contracts';
import { placesOnMap } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { isSeenAround, mainSpot, nearestPlace, outlineOf, spotAt } from './nearest-place.ts';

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

/** Whether a point is on the inner side of every piece of the line. */
function isInside(line: ReturnType<typeof outlineOf>, x: number, z: number): boolean {
  return line.every((from, index) => {
    const to = line[(index + 1) % line.length] ?? from;
    return (to.x - from.x) * (z - from.z) - (to.z - from.z) * (x - from.x) > -1e-6;
  });
}

describe('the line that goes round what is pointed at (NAV-25)', () => {
  it('has inside what the camera looks at, in every place', () => {
    const outside = placeIds.filter((id) => {
      const { x, z } = placesOnMap[id].wide;
      return !isInside(outlineOf(mainSpot(id), 128), x, z);
    });
    expect(outside).toEqual([]);
  });

  // The corners of each building, on the map. The line went through the middle of them: it went round the door that the
  // camera looks at
  it.each([
    { place: 'teleco', corners: '-3.2,65 9.6,65.4 9.8,73 1.4,74' },
    { place: 'gradiant', corners: '8.4,75.6 7.6,78.4 18.6,84 19.4,80.4' },
    { place: 'plexus', corners: '23.6,4 23,8 36.4,7.4 36,11' },
    { place: 'hairdressers', corners: '35.6,-27.4 41.4,-27.8 42.6,-24 35.6,-23.6' },
    { place: 'furancho', corners: '-10.8,25 -6.4,26 -11.4,30.4 -5.8,28.6' },
  ] as const)('leaves no corner of it outside: $place', ({ place, corners }) => {
    const line = outlineOf(mainSpot(place), 128);
    const outside = corners.split(' ').filter((corner) => {
      const [x = 0, z = 0] = corner.split(',').map(Number);
      return !isInside(line, x, z);
    });
    expect(outside).toEqual([]);
  });
});

describe('from how near the line is drawn (NAV-25)', () => {
  it('is not, for who is already at the door: it would cross what they look at', () => {
    const doors = ['teleco', 'furancho', 'borja'] as const;
    const drawn = doors.filter((id) => isSeenAround(mainSpot(id), placesOnMap[id].wide.distance));
    expect(drawn).toEqual([]);
  });

  it('is, in every place, for who looks at the map', () => {
    expect(placeIds.filter((id) => !isSeenAround(mainSpot(id), 60))).toEqual([]);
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
