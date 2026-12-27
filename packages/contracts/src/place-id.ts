import { z } from 'zod';

/**
 * Every place of the map that has a card. Position, text and model are all keyed by these ids.
 *
 * What shows somebody who is not public is here because they have agreed, and never says an address.
 */
export const placeIds = [
  'borja',
  'lighthouse',
  'harbour',
  'frades',
  'house',
  'hairdressers',
  'farm',
  'horreo',
  'cornfield',
  'stones',
  'fiesta',
  'ordes',
  'workshop',
  'greens',
  'lp45',
  'santiago',
  'arteixo',
  'coruna',
  'vigo',
  'furancho',
  'hillfort',
  'terraces',
  'antenna',
  'mr-mars',
] as const;

export const placeIdSchema = z.enum(placeIds);
export type PlaceId = z.infer<typeof placeIdSchema>;
