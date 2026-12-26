import { placeTexts, siteTexts } from '@bpaz/content';
import { placeIdSchema } from '@bpaz/contracts';
import { createFileRoute, notFound } from '@tanstack/react-router';

import { pageHead } from '../shared/i18n/page-head.ts';
import { WorldPage } from '../world/ui/WorldPage.tsx';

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
  return <WorldPage place={place} />;
}
