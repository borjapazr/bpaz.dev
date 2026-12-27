import { locales, surfaceSchema, surfaceWith } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { drawingOf, type Show } from './drawings.ts';
import { entryAt, libraryFor } from './library.ts';
import { search } from './search.ts';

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

  it.each([
    ['¿Quién suelda?', 'place:farm'],
    ['¿A qué se dedica su padre?', 'place:farm'],
    ['¿Quién es María Jesús?', 'place:hairdressers'],
    ['¿De qué año es la casa?', 'place:house'],
  ])('knows the village: %s', (question, found) => {
    expect(search(question, libraryFor('es', published))[0]?.id).toBe(found);
  });

  it('knows what the page of a place is about, in the language of its address', () => {
    expect(entryAt('/gl/world/furancho', published)?.title).toBe('O furancho');
    expect(entryAt('/en/world/vigo', published)?.id).toBe('place:vigo');
    expect(entryAt('/es/about', published)).toBeNull();
    expect(entryAt('/es/world/atlantis', published)).toBeNull();
  });
});

describe('what Jen draws', () => {
  it.each<Show>([
    { what: 'career' },
    { what: 'places', places: ['vigo', 'horreo'] },
    { what: 'tour', stops: ['frades', 'vigo', 'santiago'] },
    { what: 'projects' },
    { what: 'toolbox' },
    { what: 'articles' },
  ])('$what is in the catalogue, in every language', (show) => {
    for (const locale of locales) {
      const drawing = drawingOf(show, locale, { drafts: true });
      const surface = drawing && surfaceWith('one', drawing);
      expect(surfaceSchema.safeParse(surface).success).toBe(true);
    }
  });

  it('draws nothing when there is nothing to draw', () => {
    expect(drawingOf({ what: 'tour', stops: ['vigo'] }, 'es', published)).toBeNull();
  });
});
