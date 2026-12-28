import { isLocale } from '@bpaz/contracts';
import { createFileRoute, notFound, Outlet } from '@tanstack/react-router';
import { useEffect } from 'react';

import { AssistantBar } from '../assistant/ui/AssistantBar.tsx';
import { BlueprintStage } from '../blueprint/ui/BlueprintStage.tsx';
import { useSiteText } from '../shared/i18n/use-locale.ts';
import { rememberPresses } from '../shared/stage/last-press.ts';
import { useHere } from '../shared/stage/use-here.ts';
import { TopBar } from '../shared/top-bar/TopBar.tsx';
import { SiteFooter } from '../shared/ui/SiteFooter.tsx';

/**
 * The one stage of the site. The drawing and Jen live here, outside the pages, so they stay
 * alive when the visitor goes from one page to another.
 */
export const Route = createFileRoute('/$locale')({
  params: {
    parse: ({ locale }) => {
      if (!isLocale(locale)) throw notFound();
      return { locale };
    },
  },
  component: Stage,
});

function Stage() {
  const text = useSiteText();
  const { page } = useHere();
  useEffect(rememberPresses, []);
  return (
    <>
      <a className="skip-link" href="#content">
        {text.navigation.skip}
      </a>
      <TopBar />
      <BlueprintStage />
      <main id="content" tabIndex={-1}>
        <Outlet />
        {page === 'world' ? null : <SiteFooter />}
      </main>
      <AssistantBar />
    </>
  );
}
