import { type Locale, placeIds, toPublicPath } from '@bpaz/contracts';

import { type LibraryOptions, listArticles } from '../articles/library.ts';
import { placeTexts } from '../places/index.ts';
import { siteTexts } from '../site/index.ts';
import { otherWords } from './other-words.ts';
import type { Findable } from './search.ts';

/** Everything Jen can bring, with its address in the language of the visitor. */
export function libraryFor(locale: Locale, options: LibraryOptions): Findable[] {
  const articles = listArticles(locale, options).map((article) => ({
    id: `article:${article.slug}`,
    title: article.title,
    text: article.summary,
    href: toPublicPath(`/${locale}/writing/${article.slug}`),
  }));
  const places = placeIds.map((id) => ({
    id: `place:${id}`,
    title: placeTexts[locale][id].name,
    text: placeTexts[locale][id].paragraphs.join(' '),
    href: toPublicPath(`/${locale}/world/${id}`),
  }));
  const { about } = siteTexts[locale];
  const career = about.stages.map((stage) => ({
    id: `stage:${stage.title}`,
    title: stage.title,
    text: `${stage.when}. ${stage.text}`,
    href: toPublicPath(`/${locale}/about`),
  }));
  return [...articles, ...places, ...career].map((entry) =>
    Object.assign(entry, { otherWords: otherWords[entry.id]?.[locale] ?? '' }),
  );
}
