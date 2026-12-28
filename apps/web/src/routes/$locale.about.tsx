import { profileData, siteTexts } from '@bpaz/content';
import { createFileRoute } from '@tanstack/react-router';

import { AboutPage } from '../about/ui/AboutPage.tsx';
import { pageHead } from '../shared/i18n/page-head.ts';

export const Route = createFileRoute('/$locale/about')({
  head: ({ params }) => {
    const { title, description } = siteTexts[params.locale].meta.pages.about;
    return pageHead({
      locale: params.locale,
      path: '/about',
      title,
      description,
      picture: 'about',
      data: profileData(params.locale),
    });
  },
  component: AboutPage,
});
