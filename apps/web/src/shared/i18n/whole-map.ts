import type { Locale } from '@bpaz/contracts';

/**
 * The address of the map with no place in it. It has to be said: the router fills an optional part
 * that is missing with the one of the current page, so the link would lead to where you already are.
 */
export function wholeMap(locale: Locale): { locale: Locale } {
  const params = { locale, place: undefined };
  return params;
}
