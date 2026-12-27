import { profileData, siteTexts } from '@bpaz/content';
import { createFileRoute } from '@tanstack/react-router';

import { AboutPage } from '../about/ui/AboutPage.tsx';
import { pageHead } from '../shared/i18n/page-head.ts';

export const Route = createFileRoute('/$locale/about')({
  head: ({ params }) => {
    const { title, lead } = siteTexts[params.locale].about;
    return pageHead({
      locale: params.locale,
      path: '/about',
      title,
      description: lead,
      data: profileData(params.locale),
    });
  },
  component: AboutPage,
});
