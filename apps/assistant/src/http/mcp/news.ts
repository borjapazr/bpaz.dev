import { type ArticleSummary, listArticles } from '@bpaz/content';
import { localeSchema } from '@bpaz/contracts';
import { EventsExtension } from '@modelcontextprotocol/server/ext/events';
import { z } from 'zod';

import { origin } from '../identity.ts';

const hour = 3_600_000;

/** When it came out. Two of the same day go by name, so that everybody sees them in the same order. */
const positionOf = ({ published, slug }: ArticleSummary) => `${published}/${slug}`;

/**
 * What an assistant can wait for: a new article. It asks now and then, and nothing is kept about who does, so it is the
 * feed of the site for whoever does not read feeds. The extension is new and this is an experiment. See
 * https://modelcontextprotocol.io/extensions/events/overview.
 */
export const news = new EventsExtension({ pollSubscriptionTtlMs: 4 * hour });

news.registerEvent('article.published', {
  description:
    'Borja Paz has published an article on bpaz.dev. It says its title, what it is about and its address: read it with the tool `read`.',
  inputSchema: z.object({
    language: localeSchema.default('en').describe('es (Spanish), gl (Galician) or en (English)'),
  }),
  payloadSchema: z.object({ title: z.string(), summary: z.string(), url: z.url() }),
  // With the other two, somebody would have a line open for weeks to hear about two articles
  delivery: { push: false, webhook: false },
  check({ maxEvents = 100 }, { language }, cursor) {
    const all = listArticles(language, { drafts: false }).toSorted((one, other) =>
      positionOf(one).localeCompare(positionOf(other)),
    );
    const later = cursor === null ? [] : all.filter((article) => positionOf(article) > cursor);
    const now = later.slice(0, maxEvents);
    const last = (cursor === null ? all : now).at(-1);
    return {
      events: now.map(({ slug, title, summary, published }) => ({
        eventId: slug,
        timestamp: `${published}T00:00:00Z`,
        data: { title, summary, url: `${origin}/${language}/writing/${slug}` },
      })),
      cursor: last ? positionOf(last) : (cursor ?? ''),
      hasMore: later.length > now.length,
      nextPollMs: hour,
    };
  },
});
