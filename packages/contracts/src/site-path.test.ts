import { describe, expect, it } from 'vitest';

import { toInternalPath, toPublicPath } from './site-path.ts';

describe('addresses in each language', () => {
  it.each([
    ['/es/writing/abliterated-models', '/es/escritos/abliterated-models'],
    ['/gl/about', '/gl/quen-son'],
    ['/en/world/lighthouse', '/en/world/lighthouse'],
    ['/es', '/es'],
    ['/', '/'],
  ])('%s is shown as %s, and comes back', (internal, shown) => {
    expect(toPublicPath(internal)).toBe(shown);
    expect(toInternalPath(shown)).toBe(internal);
  });

  it('leaves unknown addresses alone, so they end in the not found page', () => {
    expect(toInternalPath('/es/nope')).toBe('/es/nope');
    expect(toInternalPath('/fr/escritos')).toBe('/fr/escritos');
  });
});
