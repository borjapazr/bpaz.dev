import { describe, expect, it, vi } from 'vitest';

import type { WrittenSummary } from './article.ts';
import { findArticle, listArticles, readArticle } from './library.ts';

const written = vi.hoisted(() =>
  (
    [
      ['everywhere', 'es', false],
      ['everywhere', 'gl', false],
      ['only-spanish', 'es', false],
      ['unfinished', 'es', true],
    ] as const
  ).map(([slug, locale, draft]): WrittenSummary => ({
    slug,
    locale,
    draft,
    title: `${slug} in ${locale}`,
    summary: 'A sentence.',
    published: '2026-12-27',
    topic: 'ai',
    emblem: 'lamp',
    minutes: 1,
  })),
);
vi.mock(import('../../generated/summaries.ts'), () => ({ summaries: written }));
vi.mock(import('../../generated/texts.ts'), () => ({
  texts: {
    'only-spanish.es': async () =>
      Promise.resolve({ text: { html: '<p>Hola.</p>', headings: [] } }),
    'unfinished.es': async () =>
      Promise.resolve({ text: { html: '<p>Aún no.</p>', headings: [] } }),
  },
}));

const published = { drafts: false };

describe('the articles', () => {
  it('are in the language of the reader and, without a translation, in Spanish', () => {
    expect(listArticles('gl', published).map(({ title }) => title)).toEqual([
      'everywhere in gl',
      'only-spanish in es',
    ]);
  });

  it('have their turn from the newest, and a draft counts only for who writes it (WEB-09)', () => {
    expect(listArticles('es', published).map(({ slug, place }) => [slug, place])).toEqual([
      ['everywhere', 1],
      ['only-spanish', 2],
    ]);
    expect(listArticles('es', { drafts: true }).map(({ place }) => place)).toEqual([1, 2, 3]);
    expect(findArticle('only-spanish', 'gl', published)?.place).toBe(2);
  });

  it('keep drafts for whoever is writing them', () => {
    expect(findArticle('unfinished', 'es', published)).toBeUndefined();
    expect(findArticle('unfinished', 'es', { drafts: true })?.slug).toBe('unfinished');
    expect(listArticles('es', published)).toHaveLength(2);
    expect(listArticles('es', { drafts: true })).toHaveLength(3);
  });

  it('bring their text only when somebody opens them (PRF-09)', async () => {
    expect(listArticles('gl', published)[1]).not.toHaveProperty('html');
    // In the only language that it has
    await expect(readArticle('only-spanish', 'gl', published)).resolves.toMatchObject({
      locale: 'es',
      html: '<p>Hola.</p>',
    });
    await expect(readArticle('unfinished', 'es', published)).resolves.toBeUndefined();
    await expect(readArticle('nobody-wrote-it', 'es', published)).resolves.toBeUndefined();
  });
});
