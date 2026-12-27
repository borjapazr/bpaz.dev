import { describe, expect, it } from 'vitest';

import { contentLibrary } from '../src/answer-question/adapters/content-library.ts';
import { aboutBorja, aboutTheMap } from './questions.ts';

describe('what the model is given to answer (AST-03)', () => {
  it.each([...aboutBorja, ...aboutTheMap])('$question', ({ question, locale, expected }) => {
    const right = 'oneOf' in expected ? expected.oneOf : [];
    const given = contentLibrary.find(question, locale).map(({ id }) => id);
    expect(given.filter((id) => right.includes(id))).not.toEqual([]);
  });
});
