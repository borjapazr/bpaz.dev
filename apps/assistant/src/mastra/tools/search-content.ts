import { defaultLocale, localeSchema } from '@bpaz/contracts';
import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

import { contentLibrary } from '../../answer-question/adapters/content-library.ts';

const sourceSchema = z.object({
  id: z.string(),
  title: z.string(),
  text: z.string(),
  href: z.string(),
});

export const searchInputSchema = z.object({
  query: z.string().describe('A few words, not a sentence'),
});
export const searchResultSchema = z.object({ sources: z.array(sourceSchema) });

export const searchContent = createTool({
  id: 'search-content',
  description:
    'Searches everything on this site: articles, places on the map, his career, his projects, what he works with and how the site is made. Use it with other words when the sources you were given do not answer.',
  inputSchema: searchInputSchema,
  outputSchema: searchResultSchema,
  execute: async ({ query }, { requestContext }) => {
    const locale = localeSchema.catch(defaultLocale).parse(requestContext?.get('locale'));
    return { sources: [...contentLibrary.find(query, locale)] };
  },
});
