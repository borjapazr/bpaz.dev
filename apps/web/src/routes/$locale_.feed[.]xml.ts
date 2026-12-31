import { feedOf } from '@bpaz/content';
import { isLocale } from '@bpaz/contracts';
import { createFileRoute } from '@tanstack/react-router';

import { showDrafts } from '../shared/show-drafts.ts';

/**
 * One feed per language: nobody gets the same article three times. It is not inside the pages of a language, that is what
 * the low bar of its name says: they throw a page when the language does not exist, and here there is nobody to draw it.
 */
export const Route = createFileRoute('/$locale_/feed.xml')({
  server: {
    handlers: {
      GET: ({ params }) =>
        isLocale(params.locale)
          ? new Response(feedOf(params.locale, { drafts: showDrafts }), {
              headers: {
                'content-type': 'application/rss+xml; charset=utf-8',
                'cache-control': 'public, max-age=3600',
              },
            })
          : new Response(null, { status: 404 }),
    },
  },
});
