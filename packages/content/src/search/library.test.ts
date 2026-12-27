import { locales, surfaceSchema, surfaceWith } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { drawingOf, type Show } from './drawings.ts';
import { entryAt, libraryFor } from './library.ts';

const published = { drafts: false };

describe('what Jen knows', () => {
  it.each(locales)('has no two things with the same name in %s', (locale) => {
    const ids = libraryFor(locale, published).map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('knows the same in every language', () => {
    const kinds = locales.map((locale) =>
      libraryFor(locale, published)
        .map(({ id }) => id.split(':')[0])
        .join(' '),
    );
    expect(new Set(kinds).size).toBe(1);
  });

  it('knows what the page of a place is about, in the language of its address', () => {
    expect(entryAt('/gl/mundo/furancho', published)?.title).toBe('O furancho');
    expect(entryAt('/en/world/vigo', published)?.id).toBe('place:vigo');
    expect(entryAt('/es/quien-soy', published)).toBeNull();
    expect(entryAt('/es/mundo/atlantis', published)).toBeNull();
  });
});

describe('what Jen draws', () => {
  it.each<Show>([
    { what: 'career' },
    { what: 'places', places: ['vigo', 'horreo'] },
    { what: 'tour', stops: ['frades', 'vigo', 'santiago'] },
    { what: 'projects' },
    { what: 'toolbox' },
  ])('$what is in the catalogue, in every language', (show) => {
    for (const locale of locales) {
      const drawing = drawingOf(show, locale, published);
      const surface = drawing && surfaceWith('one', drawing);
      expect(surfaceSchema.safeParse(surface).success).toBe(true);
    }
  });

  it('draws nothing when there is nothing to draw', () => {
    expect(drawingOf({ what: 'articles' }, 'es', published)).toBeNull();
    expect(drawingOf({ what: 'tour', stops: ['vigo'] }, 'es', published)).toBeNull();
  });
});
