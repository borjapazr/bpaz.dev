import { blogData, listArticles, siteTexts } from '@bpaz/content';
import { createFileRoute } from '@tanstack/react-router';

import { pageHead } from '../shared/i18n/page-head.ts';
import { showDrafts } from '../shared/show-drafts.ts';
import { WritingPage } from '../writing/ui/WritingPage.tsx';

export const Route = createFileRoute('/$locale/writing/')({
  loader: ({ params }) => listArticles(params.locale, { drafts: showDrafts }),
  head: ({ params, loaderData }) => {
    const { title, description } = siteTexts[params.locale].meta.pages.writing;
    return pageHead({
      locale: params.locale,
      path: '/writing',
      title,
      description,
      picture: 'writing',
      data: blogData(params.locale, loaderData ?? []),
    });
  },
  component: Writing,
});

function Writing() {
  return <WritingPage articles={Route.useLoaderData()} />;
}
