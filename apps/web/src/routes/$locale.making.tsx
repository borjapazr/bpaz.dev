import { listArticles, pageData, siteTexts } from '@bpaz/content';
import { createFileRoute } from '@tanstack/react-router';

import { MakingPage } from '../making/ui/MakingPage.tsx';
import { pageHead } from '../shared/i18n/page-head.ts';
import { showDrafts } from '../shared/show-drafts.ts';

const article = 'how-this-site-was-made';

export const Route = createFileRoute('/$locale/making')({
  // A draft has no page, so nothing may lead to it
  loader: ({ params }) =>
    listArticles(params.locale, { drafts: showDrafts }).find(({ slug }) => slug === article)
      ?.slug ?? null,
  head: ({ params }) => {
    const { title, description } = siteTexts[params.locale].meta.pages.making;
    return pageHead({
      locale: params.locale,
      path: '/making',
      title,
      description,
      picture: 'making',
      data: pageData(params.locale, '/making', title),
    });
  },
  component: Making,
});

function Making() {
  return <MakingPage article={Route.useLoaderData()} />;
}
