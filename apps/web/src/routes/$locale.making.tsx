import { makingTexts } from '@bpaz/content';
import { createFileRoute } from '@tanstack/react-router';

import { MakingPage } from '../making/ui/MakingPage.tsx';
import { pageHead } from '../shared/i18n/page-head.ts';

export const Route = createFileRoute('/$locale/making')({
  head: ({ params }) => {
    const { title, lead } = makingTexts[params.locale];
    return pageHead({ locale: params.locale, path: '/making', title, description: lead });
  },
  component: MakingPage,
});
