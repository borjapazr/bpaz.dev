import { placeTexts, siteTexts } from '@bpaz/content';
import {
  type MomentOfDay,
  momentSchema,
  placeIdSchema,
  readTour,
  type WeatherId,
  weatherIdSchema,
} from '@bpaz/contracts';
import { createFileRoute, notFound, useHydrated } from '@tanstack/react-router';

import { pageHead } from '../shared/i18n/page-head.ts';
import { WorldPage } from '../world/ui/WorldPage.tsx';

interface WorldSearch {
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
  validateSearch: ({ tour, moment, weather }: Record<string, unknown>): WorldSearch => {
    const sky = {
      moment: momentSchema.safeParse(moment).data,
      weather: weatherIdSchema.safeParse(weather).data,
    };
    return {
      ...(typeof tour === 'string' ? { tour } : {}),
      ...(sky.moment ? { moment: sky.moment } : {}),
      ...(sky.weather ? { weather: sky.weather } : {}),
    };
  },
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
  const { tour, moment, weather } = Route.useSearch();
  // The page was written without knowing about tours, so the first drawing has to agree with it
  const stops = useHydrated() ? readTour(tour) : null;
  return <WorldPage place={place} tour={stops} moment={moment} weather={weather} />;
}
