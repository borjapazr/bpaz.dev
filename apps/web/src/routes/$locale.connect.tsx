import { connectPages, pageData } from '@bpaz/content';
import { createFileRoute } from '@tanstack/react-router';

import { ConnectPage } from '../connect/ui/ConnectPage.tsx';
import { pageHead } from '../shared/i18n/page-head.ts';

export const Route = createFileRoute('/$locale/connect')({
  head: ({ params }) => {
    const { title, summary } = connectPages[params.locale];
    return pageHead({
      locale: params.locale,
      path: '/connect',
      title,
      description: summary,
      data: pageData(params.locale, '/connect', title),
    });
  },
  component: ConnectPage,
});
