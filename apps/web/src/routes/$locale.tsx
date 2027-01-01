import { isLocale } from '@bpaz/contracts';
import { createFileRoute, notFound, Outlet, useMatch } from '@tanstack/react-router';
import { useEffect, useLayoutEffect } from 'react';

import { AssistantBar } from '../assistant/ui/AssistantBar.tsx';
import { BlueprintStage } from '../blueprint/ui/BlueprintStage.tsx';
import { useSiteText } from '../shared/i18n/use-locale.ts';
import { followTheNotch } from '../shared/stage/beside-the-notch.ts';
import { listenOnTheWayIn } from '../shared/stage/ear.ts';
import { answerEarlyPresses } from '../shared/stage/early-press.ts';
import { rememberPresses } from '../shared/stage/last-press.ts';
import { TopBar } from '../shared/top-bar/TopBar.tsx';
import { SiteFooter } from '../shared/ui/SiteFooter.tsx';
import { useMapAhead } from '../world/ahead/use-map-ahead.ts';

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
  head: ({ params }) => ({
    links: [{ rel: 'manifest', href: `/${params.locale}/site.webmanifest` }],
  }),
  component: Stage,
});

function Stage() {
  const text = useSiteText();
  // What is on the screen, and not what the address says: it changes before the next page has arrived
  const isWorld = useMatch({ from: '/$locale/world/{-$place}', shouldThrow: false }) !== undefined;
  useLayoutEffect(followTheNotch, []);
  useEffect(rememberPresses, []);
  useEffect(answerEarlyPresses, []);
  useEffect(listenOnTheWayIn, []);
  useMapAhead(!isWorld);
  return (
    <>
      <a className="skip-link" href="#content">
        {text.navigation.skip}
      </a>
      <TopBar />
      <BlueprintStage />
      <main id="content" tabIndex={-1}>
        <Outlet />
        {isWorld ? null : <SiteFooter />}
      </main>
      <AssistantBar />
    </>
  );
}
