import { connectPages, pageData, readConnectPage, siteTexts } from '@bpaz/content';
import { createFileRoute } from '@tanstack/react-router';

import { ConnectPage } from '../connect/ui/ConnectPage.tsx';
import { pageHead } from '../shared/i18n/page-head.ts';

export const Route = createFileRoute('/$locale/connect')({
  loader: async ({ params }) => readConnectPage(params.locale),
  head: ({ params: { locale } }) =>
    pageHead({
      locale,
      path: '/connect',
      ...siteTexts[locale].meta.pages.connect,
      picture: 'connect',
      data: pageData(locale, '/connect', connectPages[locale].title),
    }),
  component: Connect,
});

function Connect() {
  return <ConnectPage page={Route.useLoaderData()} />;
}
