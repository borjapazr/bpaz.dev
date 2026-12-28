import { createRouter } from '@tanstack/react-router';

import { routeTree } from './routeTree.gen.ts';
import { Mishap } from './shared/ui/Mishap.tsx';
import { NotFound } from './shared/ui/NotFound.tsx';

const isWorld = ({ pathname }: { readonly pathname: string }) => pathname.split('/')[2] === 'world';

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultNotFoundComponent: NotFound,
    defaultErrorComponent: Mishap,
    defaultViewTransition: {
      // Into the world and out of it. Between pages it is the drawing that moves
      types: ({ fromLocation, toLocation }) => {
        if (!fromLocation || isWorld(fromLocation) === isWorld(toLocation)) return false;
        return [isWorld(toLocation) ? 'into-the-world' : 'out-of-the-world'];
      },
    },
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
