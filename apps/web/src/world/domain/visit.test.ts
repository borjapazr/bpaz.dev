import { visitStops } from '@bpaz/content';
import { placesOnMap, visitViews } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

describe('the guided visit on the map (NAV-13)', () => {
  it('goes round it, and only once from one end to the other', () => {
    const spots = visitStops.map((stop) => placesOnMap[stop].wide);
    const jumps = spots.slice(1).map(({ x, z }, index) => {
      const before = spots[index] ?? { x, z };
      return Math.hypot(before.x - x, before.z - z);
    });
    expect(jumps.filter((metres) => metres > 88).length).toBeLessThanOrEqual(1);
  });

  it('looks at each place from near it, also when it has a view of its own', () => {
    for (const [stop, view] of Object.entries(visitViews)) {
      const place = Object.entries(placesOnMap).find(([id]) => id === stop)?.[1];
      expect(
        Math.hypot((place?.wide.x ?? 0) - view.wide.x, (place?.wide.z ?? 0) - view.wide.z),
      ).toBeLessThan(12);
    }
  });
});
