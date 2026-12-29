import { z } from 'zod';

import { festivalIdSchema } from './festival-id.ts';
import { localeSchema } from './locale.ts';
import { placeIdSchema } from './place-id.ts';
import { secretIdSchema } from './secret-id.ts';
import { momentSchema, weatherIdSchema } from './weather.ts';

/**
 * Everything that can be done on the site, defined once.
 *
 * Buttons, Jen, URLs and WebMCP all go through these definitions, and that is what makes
 * "whatever Jen can do, you can do by hand" true. The descriptions are read by the model.
 */
export const pageSchema = z.enum([
  'home',
  'writing',
  'about',
  'world',
  'making',
  'connect',
  'privacy',
]);
export type Page = z.infer<typeof pageSchema>;

/** What the hand does on the map, for who asks for it with words. */
export const mapMoveSchema = z.enum([
  'closer',
  'farther',
  'turn-left',
  'turn-right',
  'from-above',
  'from-the-side',
  'north-up',
  'whole-country',
]);
export type MapMove = z.infer<typeof mapMoveSchema>;

export const tourStepSchema = z.enum(['next', 'back', 'leave']);
export type TourStep = z.infer<typeof tourStepSchema>;

export const actionSchema = z.discriminatedUnion('type', [
  z
    .object({ type: z.literal('open-page'), page: pageSchema })
    .describe('Opens one of the main pages of the site'),
  z
    .object({ type: z.literal('open-article'), slug: z.string().regex(/^[\da-z-]+$/) })
    .describe('Opens an article. Only slugs returned by the search are valid'),
  z
    .object({ type: z.literal('go-to-place'), place: placeIdSchema })
    .describe('Takes the visitor to a place on the map and opens its card'),
  z
    .object({
      type: z.literal('start-tour'),
      stops: z
        .array(placeIdSchema)
        .describe('From two to eight places, in their order. Empty for the guided visit'),
    })
    .describe(
      'Takes the visitor through several places of the map, one after another. With no stops, it is the guided visit of the whole map, for who has just arrived',
    ),
  z
    .object({ type: z.literal('set-theme'), theme: z.enum(['light', 'dark']) })
    .describe('Changes the page between light and dark. On the map, between day and night'),
  z
    .object({
      type: z.literal('set-sky'),
      moment: momentSchema.nullable(),
      weather: weatherIdSchema.nullable(),
    })
    .describe('Changes the hour or the weather of the map. Null for what stays as it is'),
  z
    .object({ type: z.literal('show-festival'), festival: festivalIdSchema })
    .describe('Shows on the map a festival of the Galician year, as it looks on its day'),
  z
    .object({ type: z.literal('show-secret'), secret: secretIdSchema })
    .describe(
      'Takes the visitor to something that the map hides, and it comes out. Only if they ask to see that one, or give up looking for it',
    ),
  z
    .object({ type: z.literal('show-buoys') })
    .describe('Shows all the articles on the map, each one as a buoy in the sea'),
  z
    .object({ type: z.literal('move-map'), how: mapMoveSchema })
    .describe('Moves the camera over the map, as the mouse or two fingers would'),
  z
    .object({ type: z.literal('follow-tour'), step: tourStepSchema })
    .describe('Goes on, goes back or leaves the visit or the tour that the visitor is on'),
  z
    .object({ type: z.literal('celebrate') })
    .describe('Fireworks over the map. For who has something to celebrate, or asks for them'),
  z
    .object({ type: z.literal('set-language'), language: localeSchema })
    .describe('Changes the language of the site'),
]);

export type Action = z.infer<typeof actionSchema>;
export type ActionType = Action['type'];
export type ActionOf<Type extends ActionType> = Extract<Action, { type: Type }>;
