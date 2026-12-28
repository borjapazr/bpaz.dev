import { describe, expect, it } from 'vitest';

import { nameOf, sightOf } from './sight.ts';

const asked = () => sightOf('cuvi', {});

describe('what the address asks to see (NAV-20)', () => {
  it('is the same one when the page is told again: the camera does not go twice', () => {
    expect(asked()).not.toBe(asked());
    expect(nameOf(asked())).toBe(nameOf(asked()));
  });

  it('is another one from another place, from a visit and from nowhere', () => {
    const names = [
      nameOf(sightOf('cuvi', {})),
      nameOf(sightOf('cuvi', {}, true)),
      nameOf(sightOf('teleco', {})),
      nameOf(sightOf(undefined, { secret: 'galleon' })),
      nameOf(null),
    ];
    expect(new Set(names).size).toBe(names.length);
  });
});
