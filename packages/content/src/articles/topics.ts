import { type ArticleSummary, type Topic, topics } from './article.ts';

/** The topics that have something to read, always in the same order. */
export function topicsOf(articles: readonly Pick<ArticleSummary, 'topic'>[]): readonly Topic[] {
  return topics.filter((topic) => articles.some((article) => article.topic === topic));
}
