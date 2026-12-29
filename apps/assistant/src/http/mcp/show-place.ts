import { markdownOf, placeTexts } from '@bpaz/content';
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
        'Shows a place of the miniature Galicia of Borja Paz: where he works, studied or grew up, towns, villages and things to see. Its address opens the same place on the 3D map. Use it when somebody wants to see the map or a place, or asks where something is.',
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
        url: z
          .url()
          .describe('Its page. In a browser it opens on the 3D map, in front of the place'),
        near: z.array(z.object({ place: placeIdSchema, name: z.string() })),
      }),
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
      _meta: { ui: { resourceUri: cardUri } },
    },
    ({ place, language }) => {
      const { name, paragraphs, list } = placeTexts[language][place];
      const path = `/${language}/world/${place}`;
      const rows = list?.rows.map(({ term, text }) => `${term}. ${text}`) ?? [];
      const text = paragraphs.toSpliced(list?.after ?? paragraphs.length, 0, ...rows);
      const near = nearTo(place).map((id) => ({ place: id, name: placeTexts[language][id].name }));
      const others = near.map(({ place: id, name: called }) => `${called} (${id})`).join(', ');
      return {
        content: [
          {
            type: 'text',
            text: `${markdownOf(path, { drafts: false })}\nNear it, for show_place: ${others}`,
          },
        ],
        structuredContent: { place, language, name, text, url: origin + path, near },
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
