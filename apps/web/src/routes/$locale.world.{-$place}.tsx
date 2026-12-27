import { listArticles, placeTexts, siteTexts, visitStepAt } from '@bpaz/content';
import {
  type FestivalId,
  festivalIdSchema,
  finishedTour,
  guidedTour,
  type MomentOfDay,
  momentSchema,
  placeIdSchema,
  readTour,
  type WeatherId,
  weatherIdSchema,
} from '@bpaz/contracts';
import { createFileRoute, notFound, useHydrated } from '@tanstack/react-router';
import { useMemo } from 'react';

import { pageHead } from '../shared/i18n/page-head.ts';
import { showDrafts } from '../shared/show-drafts.ts';
import { sightOf } from '../world/ui/sight.ts';
import { WorldPage } from '../world/ui/WorldPage.tsx';

interface WorldSearch {
  /** Its buoy is what somebody comes to see. */
  article?: string;
  /** A festival of the year, on its day. */
  festival?: FestivalId;
  /** `guided`, `finished`, or the stops of one that somebody has made. */
  tour?: string;
  moment?: MomentOfDay;
  weather?: WeatherId;
}

/** Every place has an address, and its text is in the HTML even if the 3D never arrives. */
export const Route = createFileRoute('/$locale/world/{-$place}')({
  params: {
    parse: ({ place }) => {
      if (place === undefined) return {};
      const known = placeIdSchema.safeParse(place);
      if (!known.success) throw notFound();
      return { place: known.data };
    },
  },
  validateSearch: ({
    article,
    festival,
    tour,
    moment,
    weather,
  }: Record<string, unknown>): WorldSearch => {
    const day = festivalIdSchema.safeParse(festival).data;
    const sky = {
      moment: momentSchema.safeParse(moment).data,
      weather: weatherIdSchema.safeParse(weather).data,
    };
    return {
      ...(typeof article === 'string' ? { article } : {}),
      ...(day ? { festival: day } : {}),
      ...(typeof tour === 'string' ? { tour } : {}),
      ...(sky.moment ? { moment: sky.moment } : {}),
      ...(sky.weather ? { weather: sky.weather } : {}),
    };
  },
  loader: ({ params }) => listArticles(params.locale, { drafts: showDrafts }),
  head: ({ params }) => {
    const place = params.place && placeTexts[params.locale][params.place];
    const { title, lead } = siteTexts[params.locale].world;
    return pageHead({
      locale: params.locale,
      path: params.place ? `/world/${params.place}` : '/world',
      title: place ? place.name : title,
      description: place ? place.paragraphs[0] : lead,
    });
  },
  component: World,
});

function World() {
  const { place } = Route.useParams();
  const search = Route.useSearch();
  const articles = Route.useLoaderData();
  // The page was written without knowing what comes after the `?`: the first drawing has to agree
  const { article, festival, tour, moment, weather } = useHydrated() ? search : {};
  const visit = tour === guidedTour ? visitStepAt(place) : null;
  const isGuided = visit !== null;
  const sight = useMemo(
    () =>
      sightOf(
        place,
        articles.find(({ slug }) => slug === article),
        festival,
        isGuided,
      ),
    [place, articles, article, festival, isGuided],
  );
  return (
    <WorldPage
      sight={sight}
      articles={articles}
      tour={readTour(tour)}
      visit={visit}
      isVisitOver={tour === finishedTour && !place}
      moment={moment ?? visit?.moment}
      weather={weather ?? (visit ? 'clear' : undefined)}
    />
  );
}
