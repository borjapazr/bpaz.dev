import { z } from 'zod';

import { festivalIdSchema } from './festival-id.ts';
import { localeSchema } from './locale.ts';
import { placeIdSchema } from './place-id.ts';
import { momentSchema, weatherIdSchema } from './weather.ts';

/**
 * Everything that can be done on the site, defined once.
 *
 * Buttons, Jen, URLs and WebMCP all go through these definitions, and that is what makes
 * "whatever Jen can do, you can do by hand" true. The descriptions are read by the model.
 */
export const pageSchema = z.enum(['home', 'writing', 'about', 'world', 'making', 'privacy']);
export type Page = z.infer<typeof pageSchema>;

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
    .object({ type: z.literal('set-language'), language: localeSchema })
    .describe('Changes the language of the site'),
]);

export type Action = z.infer<typeof actionSchema>;
export type ActionType = Action['type'];
export type ActionOf<Type extends ActionType> = Extract<Action, { type: Type }>;
