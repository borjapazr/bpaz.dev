import { type PlaceId, placeIdSchema } from './place-id.ts';

const shortest = 2;
const longest = 8;

/** Every stop once, and not too many: nobody finishes a tour of twenty. */
export function tourOf(stops: readonly PlaceId[]): readonly PlaceId[] | null {
  const once = [...new Set(stops)].slice(0, longest);
  return once.length < shortest ? null : once;
}

/** A tour travels in the address, so it can be shared: `?tour=frades.vigo.santiago`. */
export function writeTour(stops: readonly PlaceId[]): string {
  return stops.join('.');
}

export function readTour(text: unknown): readonly PlaceId[] | null {
  if (typeof text !== 'string') return null;
  const stops = text.split('.').flatMap((stop) => {
    const place = placeIdSchema.safeParse(stop);
    return place.success ? [place.data] : [];
  });
  return tourOf(stops);
}
