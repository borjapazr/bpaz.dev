import type { Locale } from '@bpaz/contracts';

import { articles } from '../../generated/articles.ts';
import type { Article, ArticleSummary } from './article.ts';

export interface LibraryOptions {
  /** Drafts are only for the person writing them. */
  readonly drafts: boolean;
}

function summaryOf({
  html: _html,
  text: _text,
  headings: _headings,
  ...summary
}: Article): ArticleSummary {
  return summary;
}

/** Articles for a reader of a language. One without a translation appears in Spanish, and says so. */
export function listArticles(locale: Locale, { drafts }: LibraryOptions): ArticleSummary[] {
  const visible = articles.filter((article) => drafts || !article.draft);
  const slugs = [...new Set(visible.map((article) => article.slug))];
  return slugs.flatMap((slug) => {
    const article = pick(visible, slug, locale);
    return article ? [summaryOf(article)] : [];
  });
}

export function findArticle(
  slug: string,
  locale: Locale,
  { drafts }: LibraryOptions,
): Article | undefined {
  return pick(
    articles.filter((article) => drafts || !article.draft),
    slug,
    locale,
  );
}

function pick(from: readonly Article[], slug: string, locale: Locale): Article | undefined {
  const versions = from.filter((article) => article.slug === slug);
  return (
    versions.find((article) => article.locale === locale) ??
    versions.find((article) => article.locale === 'es')
  );
}
