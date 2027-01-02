import { describe, expect, it } from 'vitest';

import { houses, observatory } from './houses.ts';

describe('the grain of what is painted with one colour (WLD-20)', () => {
  it('puts tiles on the roofs of clay, and dust on the ground of Mars, that has their colour', () => {
    expect(houses.fragmentBody).toContain('isClay');
    expect(observatory.fragmentBody).not.toContain('isClay');
    expect(observatory.fragmentBody).toContain('isDust');
  });

  it('is two materials for the card, and each one is known by its name', () => {
    expect(observatory.name).not.toBe(houses.name);
  });
});
