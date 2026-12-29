import { pageData } from '@bpaz/content';
import { createFileRoute } from '@tanstack/react-router';

import { PrivacyPage } from '../privacy/ui/PrivacyPage.tsx';
import { pageHead } from '../shared/i18n/page-head.ts';

export const Route = createFileRoute('/$locale/privacy')({
  loader: async ({ params }) => {
    const { knownPrivacy } = await import('../privacy/known-privacy.ts');
    return knownPrivacy(params.locale);
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) return {};
    const { title, lead } = loaderData;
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
