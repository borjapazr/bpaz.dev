import { z } from 'zod';

/**
 * Every place of the map that has a card. Position, text and model are all keyed by these ids.
 *
 * A piece that shows somebody who is not public is not here until they agree in writing.
 */
export const placeIds = [
  'borja',
  'lighthouse',
  'harbour',
  'frades',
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
