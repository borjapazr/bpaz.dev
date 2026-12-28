import { locales } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { siteTexts } from '../site/index.ts';
import { libraryFor } from './library.ts';
import { mannerIn } from './manners.ts';
import { answerFromSearch } from './search.ts';

describe('good manners, also with no model (AST-17)', () => {
  it.each([
    ['Hola', 'hello'],
    ['¡Hola, Jen!', 'hello'],
    ['Bos días', 'hello'],
    ['good morning', 'hello'],
    ['Hola, ¿qué tal?', 'howAreYou'],
    ['How are you?', 'howAreYou'],
    ['Muchas gracias', 'thanks'],
    ['Grazas', 'thanks'],
    ['Hasta luego', 'goodbye'],
    ['Eres genial', 'kind'],
  ])('%s', (said, manner) => {
    expect(mannerIn(said)).toBe(manner);
  });

  it.each([
    'Hola, ¿dónde trabaja Borja?',
    '¿Qué tal se vive en Ordes?',
    'Llévame a Vigo',
    '¿Quién es Borja?',
  ])('and a question is a question: %s', (said) => {
    expect(mannerIn(said)).toBeNull();
  });

  it('nobody who says hello is told that there is nothing about it', () => {
    for (const locale of locales) {
      const { jen } = siteTexts[locale];
      const { text, citations } = answerFromSearch(
        'hola',
        libraryFor(locale, { drafts: false }),
        jen,
      );
      expect(text).toBe(jen.manners.hello);
      expect(citations).toEqual([]);
    }
  });
});
