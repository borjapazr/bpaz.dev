import { toInternalPath, toPublicPath } from '@bpaz/contracts';
import { createRouter } from '@tanstack/react-router';

import { routeTree } from './routeTree.gen.ts';
import { NotFound } from './shared/ui/NotFound.tsx';

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultNotFoundComponent: NotFound,
    rewrite: {
      input: ({ url }) => {
        url.pathname = toInternalPath(url.pathname);
        return url;
      },
      output: ({ url }) => {
        url.pathname = toPublicPath(url.pathname);
        return url;
      },
    },
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
