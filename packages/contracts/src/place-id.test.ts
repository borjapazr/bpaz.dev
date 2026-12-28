import { describe, expect, it } from 'vitest';

import { nearTo, placeIds, zoneIds, zones } from './place-id.ts';

describe('the places of the map', () => {
  it('are in one part of the country each, and only in one', () => {
    const all = zoneIds.flatMap((id): readonly string[] => zones[id]);
    expect(all.toSorted()).toEqual(placeIds.toSorted());
  });

  it('know what is near', () => {
    expect(nearTo('tower')).toEqual(['inditex', 'arteixo', 'coruna', 'riazor', 'san-anton']);
    for (const id of placeIds) expect(nearTo(id).length).toBeGreaterThan(0);
  });
});
