import { placeTexts } from '@bpaz/content';
import { locales, placeIds } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { inShort } from './in-short.ts';

describe('what a search engine shows of a page (WEB-15)', () => {
  it('leaves a short text as it is', () => {
    expect(inShort('Aquí se vende pan.')).toBe('Aquí se vende pan.');
  });

  it('keeps the whole sentences that fit', () => {
    const first = `${'a '.repeat(50)}fin.`;
    expect(inShort(`${first} ${'b '.repeat(60)}.`)).toBe(first);
  });

  it('cuts a long sentence between two words', () => {
    const cut = inShort(`Una frase, ${'larga '.repeat(40)}y sin final`);
    expect(cut).toMatch(/larga…$/);
    expect(cut.length).toBeLessThanOrEqual(158);
  });

  it('fits for every place, in the three languages', () => {
    for (const locale of locales) {
      for (const id of placeIds) {
        const { length } = inShort(placeTexts[locale][id].paragraphs[0]);
        expect(length).toBeGreaterThan(50);
        expect(length).toBeLessThanOrEqual(158);
      }
    }
  });
});
