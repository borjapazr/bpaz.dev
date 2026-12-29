import { articleData, readArticle } from '@bpaz/content';
import { createFileRoute, notFound } from '@tanstack/react-router';

import { pageHead } from '../shared/i18n/page-head.ts';
import { showDrafts } from '../shared/show-drafts.ts';
import { ArticlePage } from '../writing/ui/ArticlePage.tsx';

export const Route = createFileRoute('/$locale/writing/$slug')({
  loader: async ({ params }) => {
    const article = await readArticle(params.slug, params.locale, { drafts: showDrafts });
    if (!article) throw notFound();
    return article;
  },
  head: ({ params, loaderData }) =>
    loaderData
      ? pageHead({
          locale: params.locale,
          path: `/writing/${loaderData.slug}`,
          title: loaderData.title,
          description: loaderData.summary,
          picture: loaderData.slug,
          published: loaderData.published,
          data: articleData(loaderData, params.locale),
        })
      : {},
  component: Article,
});

function Article() {
  return <ArticlePage article={Route.useLoaderData()} />;
}
