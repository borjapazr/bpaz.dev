import { locales } from '@bpaz/contracts';
import { expect, it } from 'vitest';

import { listArticles } from '../articles/library.ts';
import { siteTexts } from '../site/index.ts';
import { articleData, blogData, pageData, profileData, siteData } from './structured-data.ts';

it('says who he is, and nothing that is not public (WEB-15)', () => {
  const text = JSON.stringify([siteData('es'), profileData('gl')]);
  expect(text).toContain('"name":"Borja Paz Rodríguez"');
  expect(text).not.toMatch(/email|telephone|address|birth/i);
});

it('describes an article in its own language, at the address of the reader', () => {
  const [article] = listArticles('en', { drafts: true });
  if (!article) throw new Error('There is always one, at least as a draft');
  expect(articleData(article, 'en')).toMatchObject({
    '@graph': [
      {
        '@type': 'BlogPosting',
        url: `https://bpaz.dev/en/writing/${article.slug}`,
        inLanguage: 'en',
        datePublished: article.published,
      },
      { '@type': 'Person' },
      { '@type': 'BreadcrumbList' },
    ],
  });
});

it('says the way to each page, from the first one', () => {
  const steps = JSON.stringify(pageData('gl', '/world/inditex', 'Inditex'));
  expect(steps).toContain(
    '"position":3,"name":"Inditex","item":"https://bpaz.dev/gl/world/inditex"',
  );
  expect(JSON.stringify(blogData('es', []))).toContain('"@type":"Blog"');
});

it.each(locales)('fits in what a search engine shows of a title: %s', (locale) => {
  const { title, description, pages } = siteTexts[locale].meta;
  const all = [{ title, description }, ...Object.values(pages)];
  const tooLong = all.filter((page) => page.title.length > 65 || page.description.length > 175);
  expect(tooLong).toEqual([]);
  expect(all.filter((page) => page.description.length < 70)).toEqual([]);
});
