import { expect, it } from 'vitest';

import { listArticles } from '../articles/library.ts';
import { articleData, profileData, siteData } from './structured-data.ts';

it('says who he is, and nothing that is not public (WEB-15)', () => {
  const text = JSON.stringify([siteData('es'), profileData('gl')]);
  expect(text).toContain('"name":"Borja Paz Rodríguez"');
  expect(text).not.toMatch(/email|telephone|address|birth/i);
});

it('describes an article in its own language, at the address of the reader', () => {
  const [article] = listArticles('en', { drafts: true });
  if (!article) throw new Error('There is always one, at least as a draft');
  expect(articleData(article, 'en')).toMatchObject({
    '@type': 'BlogPosting',
    url: `https://bpaz.dev/en/writing/${article.slug}`,
    inLanguage: 'es',
    datePublished: article.published,
  });
});
