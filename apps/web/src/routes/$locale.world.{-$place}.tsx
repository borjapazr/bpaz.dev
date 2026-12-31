import { listArticles, pageData, siteTexts, visitStepAt } from '@bpaz/content';
import {
  type FestivalId,
  festivalIdSchema,
  finishedTour,
  guidedTour,
  type MomentOfDay,
  momentSchema,
  placeIdSchema,
  readTour,
  type SecretId,
  secretIdSchema,
  type WeatherId,
  weatherIdSchema,
} from '@bpaz/contracts';
import { createFileRoute, notFound, useHydrated } from '@tanstack/react-router';
import { useEffect, useMemo } from 'react';

import { pageHead } from '../shared/i18n/page-head.ts';
import { showDrafts } from '../shared/show-drafts.ts';
import { sightOf } from '../world/ui/sight.ts';
import { WorldPage } from '../world/ui/WorldPage.tsx';

/** What is known of each place, for whoever goes from one to another. */
const bringPlaces = async () => import('../world/known-place.ts');

interface WorldSearch {
  /** Its buoy is what somebody comes to see. */
  article?: string;
  /** A festival of the year, on its day. */
  festival?: FestivalId;
  /** Something that hides: the map takes there, and it comes out. */
  secret?: SecretId;
  /** What tells where everything is, or the buoys of all the articles. */
  open?: 'parchment' | 'buoys';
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
    secret,
    open,
    tour,
    moment,
    weather,
  }: Record<string, unknown>): WorldSearch => {
    const day = festivalIdSchema.safeParse(festival).data;
    const hidden = secretIdSchema.safeParse(secret).data;
    const sky = {
      moment: momentSchema.safeParse(moment).data,
      weather: weatherIdSchema.safeParse(weather).data,
    };
    return {
      ...(typeof article === 'string' ? { article } : {}),
      ...(day ? { festival: day } : {}),
      ...(hidden ? { secret: hidden } : {}),
      ...(open === 'parchment' || open === 'buoys' ? { open } : {}),
      ...(typeof tour === 'string' ? { tour } : {}),
      ...(sky.moment ? { moment: sky.moment } : {}),
      ...(sky.weather ? { weather: sky.weather } : {}),
    };
  },
  // They came with the page, and will not change while somebody looks at it
  staleTime: Infinity,
  loader: async ({ params: { locale, place } }) => {
    const { knownPlace } = await bringPlaces();
    return {
      articles: listArticles(locale, { drafts: showDrafts }),
      place: place ? knownPlace(locale, place) : null,
    };
  },
  head: ({ params, loaderData }) => {
    // A place that is not on the map
    if (!loaderData) return {};
    const { place } = loaderData;
    const { onTheMap, pages } = siteTexts[params.locale].meta;
    const path = params.place ? `/world/${params.place}` : '/world';
    const title = place ? onTheMap(place.name) : pages.world.title;
    return pageHead({
      locale: params.locale,
      path,
      title,
      description: place ? place.description : pages.world.description,
      picture: 'world',
      data: pageData(params.locale, path, place ? place.name : title),
    });
  },
  component: World,
});

function World() {
  // The first page was already written, so nobody has asked for them yet. On the map one can go anywhere without a network
  useEffect(() => void bringPlaces().catch(() => null), []);
  const { place } = Route.useParams();
  const search = Route.useSearch();
  const { articles } = Route.useLoaderData();
  // The page was written without knowing what comes after the `?`: the first drawing has to agree
  const { article, festival, secret, open, tour, moment, weather } = useHydrated() ? search : {};
  const visit = tour === guidedTour ? visitStepAt(place) : null;
  const isGuided = visit !== null;
  // Each stop of the visit has its hour. What a secret needs depends on the sky that there is: `domain/needed-sky.ts`
  const hour = visit?.moment;
  const sight = useMemo(
    () =>
      sightOf(
        place,
        {
          article: articles.find(({ slug }) => slug === article),
          festival,
          secret,
          areBuoys: open === 'buoys',
        },
        isGuided,
      ),
    [place, articles, article, festival, secret, open, isGuided],
  );
  return (
    <WorldPage
      sight={sight}
      articles={articles}
      tour={readTour(tour)}
      visit={visit}
      isVisitOver={tour === finishedTour && !place}
      isParchmentOpen={open === 'parchment'}
      moment={moment ?? hour}
      weather={weather ?? (hour ? 'clear' : undefined)}
    />
  );
}
