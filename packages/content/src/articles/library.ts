import type { Locale } from '@bpaz/contracts';

import { summaries } from '../../generated/summaries.ts';
import { texts } from '../../generated/texts.ts';
import type { Article, ArticleSummary } from './article.ts';

export interface LibraryOptions {
  /** Drafts are only for the person writing them. */
  readonly drafts: boolean;
}

/** Articles for a reader of a language. One without a translation appears in Spanish, and says so. */
export function listArticles(locale: Locale, { drafts }: LibraryOptions): ArticleSummary[] {
  const visible = summaries.filter((article) => drafts || !article.draft);
  const slugs = [...new Set(visible.map((article) => article.slug))];
  return slugs.flatMap((slug) => pick(visible, slug, locale) ?? []);
}

/** What is said of an article before opening it. */
export function findArticle(
  slug: string,
  locale: Locale,
  { drafts }: LibraryOptions,
): ArticleSummary | undefined {
  return pick(
    summaries.filter((article) => drafts || !article.draft),
    slug,
    locale,
  );
}

/** The whole article. Its text is a file of its own, so that nobody downloads the ones that they are not reading. */
export async function readArticle(
  slug: string,
  locale: Locale,
  options: LibraryOptions,
): Promise<Article | undefined> {
  const summary = findArticle(slug, locale, options);
  const loaded = await (summary && texts[`${slug}.${summary.locale}`]?.());
  return summary && loaded ? { ...summary, ...loaded.text } : undefined;
}

function pick(
  from: readonly ArticleSummary[],
  slug: string,
  locale: Locale,
): ArticleSummary | undefined {
  const versions = from.filter((article) => article.slug === slug);
  return (
    versions.find((article) => article.locale === locale) ??
    versions.find((article) => article.locale === 'es')
  );
}
