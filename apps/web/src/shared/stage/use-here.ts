import { type Locale, pageSchema, placeIdSchema } from '@bpaz/contracts';
import { type LinkProps, useHydrated, useLocation } from '@tanstack/react-router';
import { useState } from 'react';

import { wholeMap } from '../i18n/whole-map.ts';
import type { Here, There } from './two-sides.ts';

/** What the address says that one is looking at. */
export function useHere(): Here {
  const { pathname, search } = useLocation();
  // The page was written without knowing what comes after the `?`
  const asked: Readonly<Record<string, unknown>> = useHydrated() ? search : {};
  const [, , first, second] = pathname.split('/');
  const page = pageSchema.catch('home').parse(first);
  if (page === 'writing') return { page, article: second };
  if (page !== 'world') return { page };
  const place = placeIdSchema.safeParse(second).data;
  if (place) return { page, place };
  if (typeof asked['article'] === 'string') return { page, article: asked['article'] };
  if (asked['open'] === 'buoys') return { page, open: 'buoys' };
  const isElsewhere = ['festival', 'secret', 'tour'].some((what) => asked[what] !== undefined);
  return isElsewhere ? { page, open: 'something else' } : { page };
}

/** The last page of the website where they were, for who comes out of the map. */
export function useLastPage(here: Here): Here {
  const [last, setLast] = useState<Here>({ page: 'home' });
  const isAnother = here.page !== last.page || here.article !== last.article;
  if (here.page !== 'world' && isAnother) setLast(here);
  return last;
}

const website = {
  home: '/$locale',
  writing: '/$locale/writing',
  about: '/$locale/about',
  making: '/$locale/making',
  connect: '/$locale/connect',
  privacy: '/$locale/privacy',
} as const satisfies Record<Exclude<Here['page'], 'world'>, LinkProps['to']>;

export type Way = Pick<LinkProps, 'to' | 'params' | 'search'>;

/** Its address, in the language that they speak now. */
export function wayTo(there: There, locale: Locale): Way {
  if (there.side === 'world') {
    const { place, article, open } = there;
    return {
      to: '/$locale/world/{-$place}',
      params: place ? { locale, place } : wholeMap(locale),
      search: { ...(article === undefined ? {} : { article }), ...(open ? { open } : {}) },
    };
  }
  return there.article === undefined
    ? { to: website[there.page], params: { locale } }
    : { to: '/$locale/writing/$slug', params: { locale, slug: there.article } };
}
