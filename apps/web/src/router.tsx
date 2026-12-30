import { createRouter } from '@tanstack/react-router';

import { routeTree } from './routeTree.gen.ts';
import { forgiveSkippedChanges } from './shared/stage/skipped-change.ts';
import { isWorldAddress } from './shared/stage/two-sides.ts';
import { Mishap } from './shared/ui/Mishap.tsx';
import { NotFound } from './shared/ui/NotFound.tsx';

export function getRouter() {
  forgiveSkippedChanges();
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultNotFoundComponent: NotFound,
    defaultErrorComponent: Mishap,
    defaultViewTransition: {
      // Into the world and out of it. Between pages it is the drawing that moves
      types: ({ fromLocation, toLocation }) => {
        if (!fromLocation || isWorldAddress(fromLocation) === isWorldAddress(toLocation))
          return false;
        // The page steps aside from where it is being read: `global.css`
        document.documentElement.style.setProperty('--scrolled', `${scrollY}px`);
        return [isWorldAddress(toLocation) ? 'into-the-world' : 'out-of-the-world'];
      },
    },
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
