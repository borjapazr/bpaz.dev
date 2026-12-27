import {
  type Action,
  type Locale,
  locales,
  toPublicPath,
  tourOf,
  writeTour,
} from '@bpaz/contracts';

/** Where an action leads, seen from a page. Null for the ones that stay where they are. */
export function addressOfAction(action: Action, locale: Locale, pathname: string): string | null {
  switch (action.type) {
    case 'open-page':
      return toPublicPath(action.page === 'home' ? `/${locale}` : `/${locale}/${action.page}`);
    case 'open-article':
      return toPublicPath(`/${locale}/writing/${action.slug}`);
    case 'go-to-place':
      return toPublicPath(`/${locale}/world/${action.place}`);
    case 'start-tour': {
      const stops = tourOf(action.stops);
      if (!stops) return toPublicPath(`/${locale}/world`);
      return `${toPublicPath(`/${locale}/world/${stops[0]}`)}?tour=${writeTour(stops)}`;
    }
    case 'set-language':
      return toPublicPath(pathname.replace(languageOfThePath, `/${action.language}`));
    case 'set-theme':
      return null;
  }
}

const languageOfThePath = new RegExp(`^/(?:${locales.join('|')})(?=/|$)`);
