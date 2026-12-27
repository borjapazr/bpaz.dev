import { createFileRoute, redirect } from '@tanstack/react-router';

import { preferredLocale } from '../shared/i18n/preferred-locale.ts';
import { greetTerminal } from '../terminal/greet-terminal.ts';

/** `/` has no page of its own: it sends each visitor to their language. */
export const Route = createFileRoute('/')({
  server: {
    handlers: {
      GET: ({ request }) =>
        greetTerminal(request) ??
        new Response(null, {
          status: 302,
          headers: {
            location: `/${preferredLocale(request.headers.get('accept-language'))}`,
            vary: 'accept-language, user-agent',
          },
        }),
    },
  },
  beforeLoad: () => {
    throw redirect({
      to: '/$locale',
      params: { locale: preferredLocale(navigator.languages.join(',')) },
    });
  },
});
