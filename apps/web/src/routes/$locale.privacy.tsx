import { pageData, siteTexts } from '@bpaz/content';
import { createFileRoute } from '@tanstack/react-router';

import { PrivacyPage } from '../privacy/ui/PrivacyPage.tsx';
import { pageHead } from '../shared/i18n/page-head.ts';

export const Route = createFileRoute('/$locale/privacy')({
  loader: async ({ params }) => {
    const { knownPrivacy } = await import('../privacy/known-privacy.ts');
    return knownPrivacy(params.locale);
  },
  head: ({ params: { locale }, loaderData }) =>
    loaderData
      ? pageHead({
          locale,
          path: '/privacy',
          ...siteTexts[locale].meta.pages.privacy,
          picture: 'privacy',
          data: pageData(locale, '/privacy', loaderData.title),
        })
      : {},
  component: PrivacyPage,
});
