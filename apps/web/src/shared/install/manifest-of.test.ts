import { locales } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { prerenderedPages } from '../i18n/prerendered-pages.ts';
import { manifestOf } from './manifest-of.ts';

describe('what a browser needs to install the site (WEB-28)', () => {
  it('is the same one in every language', () => {
    expect(new Set(locales.map((locale) => manifestOf(locale).id))).toEqual(new Set(['/']));
  });

  it.each(locales)('opens in %s, and its shortcuts lead to pages that exist', (locale) => {
    const { start_url: start, shortcuts } = manifestOf(locale);
    const pages = new Set(prerenderedPages.map(({ path }) => path));
    const ways = [start, ...shortcuts.map(({ url }) => url.replace(/#.*/, ''))];
    expect(ways.filter((way) => !pages.has(way))).toEqual([]);
  });

  it('says each thing in its language', () => {
    expect(locales.map((locale) => manifestOf(locale).shortcuts.map(({ name }) => name))).toEqual([
      ['Mi mundo', 'Escritos', 'Pregúntale a Jen'],
      ['Mundo', 'Escritos', 'Pregúntalle a Jen'],
      ['My world', 'Writing', 'Ask Jen'],
    ]);
  });
});
