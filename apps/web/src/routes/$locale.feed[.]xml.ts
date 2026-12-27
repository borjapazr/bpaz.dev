import { feedOf } from '@bpaz/content';
import { isLocale } from '@bpaz/contracts';
import { createFileRoute } from '@tanstack/react-router';

import { showDrafts } from '../shared/show-drafts.ts';

/** One feed per language: nobody gets the same article three times. */
export const Route = createFileRoute('/$locale/feed.xml')({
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
