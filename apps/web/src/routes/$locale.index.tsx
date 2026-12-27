import { listArticles, siteData } from '@bpaz/content';
import { createFileRoute } from '@tanstack/react-router';

import { HomePage } from '../home/ui/HomePage.tsx';
import { pageHead } from '../shared/i18n/page-head.ts';
import { showDrafts } from '../shared/show-drafts.ts';

export const Route = createFileRoute('/$locale/')({
  loader: ({ params }) => listArticles(params.locale, { drafts: showDrafts }).slice(0, 3),
  head: ({ params }) =>
    pageHead({ locale: params.locale, path: '', data: siteData(params.locale) }),
  component: Home,
});

function Home() {
  return <HomePage latest={Route.useLoaderData()} />;
}
