import { describe, expect, it } from 'vitest';

import { preferredLocale } from './preferred-locale.ts';

describe('choosing a language', () => {
  it.each([
    ['gl-ES,gl;q=0.9,es;q=0.8', 'gl'],
    ['fr-FR,fr;q=0.9,en;q=0.7,es;q=0.4', 'en'],
    ['es;q=0.3,en;q=0.8', 'en'],
    ['ja', 'es'],
    [null, 'es'],
  ])('%s gives %s', (header, locale) => {
    expect(preferredLocale(header)).toBe(locale);
  });
});
