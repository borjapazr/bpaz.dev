import { placeTexts } from '@bpaz/content';
import { localeSchema, nearTo, placeIds, placeIdSchema } from '@bpaz/contracts';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { origin } from '../identity.ts';
import { placeCard } from './place-card.ts';

/** The card is a page: https://modelcontextprotocol.io/extensions/apps/overview. */
const cardUri = 'ui://bpaz/place.html';
const cardType = 'text/html;profile=mcp-app';

/**
 * A place of the map, inside the conversation of somebody with their own assistant. Where the application can show a
 * page, they see the country drawn and walk through it by pressing. Where it cannot, the same is said with words.
 */
export function offerPlaces(server: McpServer): void {
  server.registerTool(
    'show_place',
    {
      title: 'Show a place on the map',
      description:
        'Shows a place of the miniature Galicia of Borja Paz: where he works, studied or grew up, towns, villages and things to see. Use it when somebody wants to see the map or a place, or asks where something is.',
      inputSchema: z.object({
        place: placeIdSchema.default('lighthouse').describe('The lighthouse is where it begins'),
        language: localeSchema
          .default('en')
          .describe('es (Spanish), gl (Galician) or en (English)'),
      }),
      outputSchema: z.object({
        place: placeIdSchema,
        language: localeSchema,
        name: z.string(),
        text: z.array(z.string()),
        url: z.url(),
        near: z.array(z.object({ place: placeIdSchema, name: z.string() })),
      }),
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
      _meta: { ui: { resourceUri: cardUri } },
    },
    ({ place, language }) => {
      const { name, paragraphs } = placeTexts[language][place];
      const url = `${origin}/${language}/world/${place}`;
      const near = nearTo(place).map((id) => ({ place: id, name: placeTexts[language][id].name }));
      const others = near.map(({ place: id, name: called }) => `${called} (${id})`).join(', ');
      return {
        content: [
          {
            type: 'text',
            text: [`# ${name}`, ...paragraphs, `[3D](${url})`, `→ ${others}`].join('\n\n'),
          },
        ],
        structuredContent: { place, language, name, text: [...paragraphs], url, near },
      };
    },
  );

  server.registerResource(
    'place-card',
    cardUri,
    {
      title: 'The card of a place',
      description: `The map of Galicia with its ${placeIds.length} places. show_place opens it`,
      mimeType: cardType,
    },
    () => ({
      contents: [
        {
          uri: cardUri,
          mimeType: cardType,
          text: placeCard,
          // It asks nobody for anything: the drawing, the letters and the code go inside
          _meta: { ui: { csp: {}, prefersBorder: false } },
        },
      ],
    }),
  );
}
