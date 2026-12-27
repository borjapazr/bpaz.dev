import {
  type Drawing,
  type Locale,
  type PlaceId,
  placeIdSchema,
  toPublicPath,
  tourOf,
} from '@bpaz/contracts';
import { z } from 'zod';

import { type LibraryOptions, listArticles } from '../articles/library.ts';
import { placeTexts } from '../places/index.ts';
import { siteTexts } from '../site/index.ts';

/**
 * What a model may ask to draw. It only says what: every word and every number of the drawing
 * comes from here, so it cannot draw something that is not true.
 */
export const showSchema = z.discriminatedUnion('what', [
  z.object({ what: z.literal('career') }).describe('His path, stage by stage'),
  z
    .object({ what: z.literal('places'), places: z.array(placeIdSchema) })
    .describe('Two to four places of the map, when the answer is about several'),
  z
    .object({ what: z.literal('tour'), stops: z.array(placeIdSchema) })
    .describe('A route to propose, of three to six places in a sensible order'),
  z.object({ what: z.literal('projects') }).describe('What he has made for fun'),
  z.object({ what: z.literal('toolbox') }).describe('What he works with'),
  z.object({ what: z.literal('articles') }).describe('What he has written'),
]);
export type Show = z.infer<typeof showSchema>;

const mostPlaces = 4;

function stopsIn(locale: Locale, places: readonly PlaceId[]) {
  return places.map((place) => {
    const { name, paragraphs } = placeTexts[locale][place];
    return { place, name, text: firstSentence(paragraphs[0]) };
  });
}

/** Enough to know what a place is. The rest is on its card. */
function firstSentence(text: string): string {
  return /^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
}

/** Null when there is nothing to draw, such as the articles before the first one. */
export function drawingOf(show: Show, locale: Locale, options: LibraryOptions): Drawing | null {
  const { about } = siteTexts[locale];
  switch (show.what) {
    case 'career':
      return {
        component: 'Timeline',
        stages: about.stages.map(({ title, when, place }) => ({ title, when, place })),
      };
    case 'places': {
      const places = [...new Set(show.places)].slice(0, mostPlaces);
      return places.length === 0 ? null : { component: 'Places', places: stopsIn(locale, places) };
    }
    case 'tour': {
      const stops = tourOf(show.stops);
      return stops && { component: 'Tour', stops: stopsIn(locale, stops) };
    }
    case 'projects':
      return {
        component: 'Links',
        // Without an address of its own, the way in is this website
        links: about.projects.map(({ title, href, text }) => ({
          title,
          href: href ?? toPublicPath(`/${locale}/about`),
          text,
        })),
      };
    case 'toolbox':
      return { component: 'Toolbox', tools: [...about.tools] };
    case 'articles': {
      const links = listArticles(locale, options).map(({ slug, title, summary }) => ({
        title,
        text: summary,
        href: toPublicPath(`/${locale}/writing/${slug}`),
      }));
      return links.length === 0 ? null : { component: 'Links', links };
    }
  }
}
