import { z } from 'zod';

import { placeIdSchema } from './place-id.ts';

/**
 * What Jen can draw, as a catalogue of [A2UI](https://a2ui.org) 1.0.
 *
 * An agent does not send HTML: it names a component of this list and gives it data. The website
 * draws it with its own pieces, and what is not here cannot be drawn.
 */
export const catalogId = 'https://bpaz.dev/api/a2ui/catalog.json';

const stopSchema = z.object({ place: placeIdSchema, name: z.string(), text: z.string() });

export const componentSchemas = {
  Timeline: z
    .object({
      component: z.literal('Timeline'),
      stages: z.array(z.object({ title: z.string(), when: z.string(), place: placeIdSchema })),
    })
    .describe('Stages of a career, from the last one to the first, each with its place on the map'),
  Places: z
    .object({ component: z.literal('Places'), places: z.array(stopSchema) })
    .describe('Places of the map. Pressing one goes there'),
  Tour: z
    .object({ component: z.literal('Tour'), stops: z.array(stopSchema) })
    .describe('A route through several places, with a button that starts it'),
  Links: z
    .object({
      component: z.literal('Links'),
      links: z.array(z.object({ title: z.string(), text: z.string(), href: z.string() })),
    })
    .describe('Things to open: projects or articles'),
  Toolbox: z
    .object({
      component: z.literal('Toolbox'),
      tools: z.array(z.object({ title: z.string(), text: z.string() })),
    })
    .describe('What somebody works with, by subject'),
};

export const drawingSchema = z.discriminatedUnion('component', [
  componentSchemas.Timeline,
  componentSchemas.Places,
  componentSchemas.Tour,
  componentSchemas.Links,
  componentSchemas.Toolbox,
]);
export type Drawing = z.infer<typeof drawingSchema>;
export type DrawingOf<Name extends Drawing['component']> = Extract<Drawing, { component: Name }>;

/** The message that creates a surface. Ours have one component, and it is always the root. */
export const surfaceSchema = z.object({
  version: z.literal('1.0'),
  createSurface: z.object({
    surfaceId: z.string(),
    catalogId: z.literal(catalogId),
    components: z.tuple([z.intersection(z.object({ id: z.literal('root') }), drawingSchema)]),
  }),
});
export type Surface = z.infer<typeof surfaceSchema>;

export function surfaceWith(surfaceId: string, drawing: Drawing): Surface {
  return {
    version: '1.0',
    createSurface: { surfaceId, catalogId, components: [{ id: 'root', ...drawing }] },
  };
}

/** The catalogue as the document that other agents and renderers read. */
export function catalog() {
  return {
    catalogId,
    // Whoever does not find it here believes that it is an old one, and turns down what is drawn with it
    protocolVersion: '1.0',
    instructions:
      'Each surface has one component, called root. Texts are written in the language of the visitor.',
    components: Object.fromEntries(
      Object.entries(componentSchemas).map(([name, schema]) => [
        name,
        z.toJSONSchema(schema, { target: 'draft-2020-12' }),
      ]),
    ),
  };
}
