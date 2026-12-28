import { pageData, privacyTexts } from '@bpaz/content';
import { createFileRoute } from '@tanstack/react-router';

import { PrivacyPage } from '../privacy/ui/PrivacyPage.tsx';
import { pageHead } from '../shared/i18n/page-head.ts';

export const Route = createFileRoute('/$locale/privacy')({
  head: ({ params }) => {
    const { title, lead } = privacyTexts[params.locale];
    return pageHead({
      locale: params.locale,
      path: '/privacy',
      title,
      description: lead,
      data: pageData(params.locale, '/privacy', title),
    });
  },
  component: PrivacyPage,
});
