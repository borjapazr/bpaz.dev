import { placeTexts, siteTexts } from '@bpaz/content';
import { locales } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { signed } from './page-head.ts';

describe('the title of a page (WEB-14)', () => {
  it('ends with his name, once', () => {
    expect(signed('Vigo')).toBe('Vigo · Borja Paz');
    expect(signed('Quién es Borja Paz')).toBe('Quién es Borja Paz');
  });

  it('is seen whole, even if his name has to stay out', () => {
    const long = 'Modelos abliterados: la IA que ya no sabe decir que no';
    expect(signed(long)).toBe(long);
  });

  it.each(locales)('is of that page only, and has his name: %s', (locale) => {
    const { title, pages, onTheMap } = siteTexts[locale].meta;
    const titles = [
      title,
      ...Object.values(pages).map((page) => page.title),
      ...Object.values(placeTexts[locale]).map(({ name }) => onTheMap(name)),
    ].map(signed);
    expect(new Set(titles).size).toBe(titles.length);
    expect(titles.filter(({ length }) => length > 60)).toEqual([]);
    // One place has a name so long that there is no room for his
    expect(titles.filter((one) => !one.includes('Borja Paz')).length).toBeLessThanOrEqual(1);
  });
});
