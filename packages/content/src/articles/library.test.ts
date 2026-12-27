import { describe, expect, it, vi } from 'vitest';

import type { Article } from './article.ts';
import { findArticle, listArticles } from './library.ts';

const written = vi.hoisted(() =>
  (
    [
      ['everywhere', 'es', false],
      ['everywhere', 'gl', false],
      ['only-spanish', 'es', false],
      ['unfinished', 'es', true],
    ] as const
  ).map(([slug, locale, draft]): Article => ({
    slug,
    locale,
    draft,
    title: `${slug} in ${locale}`,
    summary: 'A sentence.',
    published: '2026-12-27',
    topic: 'ai',
    emblem: 'lamp',
    minutes: 1,
    headings: [],
    html: '<p>A sentence.</p>',
    text: 'A sentence.',
  })),
);
vi.mock(import('../../generated/articles.ts'), () => ({ articles: written }));

const published = { drafts: false };

describe('the articles', () => {
  it('are in the language of the reader and, without a translation, in Spanish', () => {
    expect(listArticles('gl', published).map(({ title }) => title)).toEqual([
      'everywhere in gl',
      'only-spanish in es',
    ]);
  });

  it('keep drafts for whoever is writing them', () => {
    expect(findArticle('unfinished', 'es', published)).toBeUndefined();
    expect(findArticle('unfinished', 'es', { drafts: true })?.slug).toBe('unfinished');
    expect(listArticles('es', published)).toHaveLength(2);
    expect(listArticles('es', { drafts: true })).toHaveLength(3);
  });

  it('go in lists without their text', () => {
    expect(listArticles('es', published)[0]).not.toHaveProperty('html');
  });
});
