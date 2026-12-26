import { listArticles, siteTexts } from '@bpaz/content';
import { createFileRoute } from '@tanstack/react-router';

import { pageHead } from '../shared/i18n/page-head.ts';
import { showDrafts } from '../shared/show-drafts.ts';
import { WritingPage } from '../writing/ui/WritingPage.tsx';

export const Route = createFileRoute('/$locale/writing/')({
  loader: ({ params }) => listArticles(params.locale, { drafts: showDrafts }),
  head: ({ params }) => {
    const { title, lead } = siteTexts[params.locale].writing;
    return pageHead({ locale: params.locale, path: '/writing', title, description: lead });
  },
  component: Writing,
});

function Writing() {
  return <WritingPage articles={Route.useLoaderData()} />;
}
