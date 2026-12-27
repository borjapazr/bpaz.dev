import { firstStop } from '@bpaz/content';
import { type Action, guidedTour, type Locale, locales, tourOf, writeTour } from '@bpaz/contracts';

/** Where an action leads, seen from a page. Null for the ones that stay where they are. */
export function addressOfAction(action: Action, locale: Locale, pathname: string): string | null {
  switch (action.type) {
    case 'open-page':
      return action.page === 'home' ? `/${locale}` : `/${locale}/${action.page}`;
    case 'open-article':
      return `/${locale}/writing/${action.slug}`;
    case 'go-to-place':
      return `/${locale}/world/${action.place}`;
    case 'start-tour': {
      if (action.stops.length === 0) {
        return `/${locale}/world/${firstStop}?tour=${guidedTour}`;
      }
      const stops = tourOf(action.stops);
      if (!stops) return `/${locale}/world`;
      return `/${locale}/world/${stops[0]}?tour=${writeTour(stops)}`;
    }
    case 'set-sky': {
      // The sky is over the map. Whoever is already there stays where they are
      const isThere = pathname.split('/')[2] === 'world';
      const wanted = Object.entries({ moment: action.moment, weather: action.weather });
      const search = new URLSearchParams(
        wanted.flatMap(([name, value]) => (value === null ? [] : [[name, value]])),
      );
      return `${isThere ? pathname : `/${locale}/world`}?${search}`;
    }
    case 'show-festival':
      return `/${locale}/world?festival=${action.festival}`;
    case 'set-language':
      return pathname.replace(languageOfThePath, `/${action.language}`);
    case 'set-theme':
      return null;
  }
}

const languageOfThePath = new RegExp(`^/(?:${locales.join('|')})(?=/|$)`);
