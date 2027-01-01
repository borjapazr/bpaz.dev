import { isLocale } from '@bpaz/contracts';
import { createFileRoute } from '@tanstack/react-router';

import { manifestOf } from '../shared/install/manifest-of.ts';

/** One for each language, since what it offers is written. Its low bar is the one of the feed. */
export const Route = createFileRoute('/$locale_/site.webmanifest')({
  server: {
    handlers: {
      GET: ({ params }) =>
        isLocale(params.locale)
          ? Response.json(manifestOf(params.locale), {
              headers: { 'content-type': 'application/manifest+json', 'cache-control': 'no-cache' },
            })
          : new Response(null, { status: 404 }),
    },
  },
});
