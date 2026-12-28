import { firstStop, visitStepAt } from '@bpaz/content';
import {
  type Action,
  finishedTour,
  guidedTour,
  type Locale,
  locales,
  placeIdSchema,
  readTour,
  type TourStep,
  tourOf,
  writeTour,
} from '@bpaz/contracts';

/** The next stop of whatever tour the visitor is on, the one before, or out of it. Null when there is none. */
function stepOf(step: TourStep, locale: Locale, pathname: string, search: string): string | null {
  const [, , , where] = pathname.split('/');
  const place = placeIdSchema.safeParse(where).data;
  const tour = new URLSearchParams(search).get('tour');
  if (!place || tour === null) return null;
  const there = `/${locale}/world`;
  if (step === 'leave') return `${there}/${place}`;
  if (tour === guidedTour) {
    const { before = null, after = null } = visitStepAt(place) ?? {};
    const to = step === 'next' ? after : before;
    if (to) return `${there}/${to}?tour=${guidedTour}`;
    return step === 'next' ? `${there}?tour=${finishedTour}` : null;
  }
  const stops = readTour(tour) ?? [];
  const to = stops[stops.indexOf(place) + (step === 'next' ? 1 : -1)];
  return to ? `${there}/${to}?tour=${tour}` : null;
}

/** Where an action leads, seen from a page. Null for the ones that stay where they are. */
export function addressOfAction(
  action: Action,
  locale: Locale,
  pathname: string,
  search = '',
): string | null {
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
      const wanted = Object.entries({ moment: action.moment, weather: action.weather });
      const asked = new URLSearchParams(
        wanted.flatMap(([name, value]) => (value === null ? [] : [[name, value]])),
      );
      return `${isInTheWorld(pathname) ? pathname : `/${locale}/world`}?${asked}`;
    }
    case 'show-festival':
      return `/${locale}/world?festival=${action.festival}`;
    case 'show-secret':
      return `/${locale}/world?secret=${action.secret}`;
    case 'show-buoys':
      return `/${locale}/world?open=buoys`;
    case 'follow-tour':
      return stepOf(action.step, locale, pathname, search);
    case 'move-map':
    case 'celebrate':
      // With the map in front there is nowhere to go
      return isInTheWorld(pathname) ? null : `/${locale}/world`;
    case 'set-language':
      return pathname.replace(languageOfThePath, `/${action.language}`);
    case 'set-theme':
      return null;
  }
}

export const isInTheWorld = (pathname: string) => pathname.split('/')[2] === 'world';

const languageOfThePath = new RegExp(`^/(?:${locales.join('|')})(?=/|$)`);
