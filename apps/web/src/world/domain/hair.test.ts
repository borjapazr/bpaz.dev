import { describe, expect, it } from 'vitest';

import { layersAt, layersOfHair } from './hair.ts';

describe('the hair of an animal', () => {
  it('has all its layers for whoever is next to it', () => {
    expect(layersAt(0, layersOfHair.plenty)).toBe(28);
    expect(layersAt(3, layersOfHair.little)).toBe(14);
  });

  it('has fewer the further it is, and never more', () => {
    const all = Array.from({ length: 80 }, (_, away) => layersAt(away, layersOfHair.plenty));
    expect(all).toEqual(all.toSorted((one, other) => other - one));
    // As the map is seen from the general view, nobody pays for it
    expect(all.at(-1)).toBe(0);
  });

  it('is still a dog and not a skin from the other side of the square', () => {
    expect(layersAt(30, layersOfHair.little)).toBeGreaterThanOrEqual(3);
  });
});
