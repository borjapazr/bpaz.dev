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
  'meadow',
  'brother',
  'bus-stop',
  'mill',
  'fiesta',
  'ordes',
  'alameda',
  'murals',
  'workshop',
  'greens',
  'lp45',
  'santiago',
  'plexus',
  'inditex',
  'arteixo',
  'coruna',
  'tower',
  'riazor',
  'san-anton',
  'vigo',
  'cuvi',
  'teleco',
  'gradiant',
  'rande',
  'cies',
  'furancho',
  'hillfort',
  'terraces',
  'antenna',
  'mr-mars',
] as const;

export const placeIdSchema = z.enum(placeIds);
export type PlaceId = z.infer<typeof placeIdSchema>;

/** Which part of the country each place is in. Whoever is in one can see what else is near. */
export const zones = {
  frades: [
    'borja',
    'brother',
    'frades',
    'house',
    'hairdressers',
    'farm',
    'horreo',
    'cornfield',
    'meadow',
    'mill',
    'bus-stop',
    'fiesta',
  ],
  ordes: ['ordes', 'alameda', 'murals', 'workshop', 'lp45', 'greens'],
  santiago: ['santiago', 'plexus'],
  coruna: ['inditex', 'arteixo', 'coruna', 'tower', 'riazor', 'san-anton'],
  vigo: ['vigo', 'gradiant', 'teleco', 'cuvi', 'rande', 'cies', 'furancho', 'hillfort'],
  sea: ['lighthouse', 'harbour'],
  inland: ['terraces', 'antenna', 'mr-mars'],
} as const satisfies Record<string, readonly PlaceId[]>;
export type ZoneId = keyof typeof zones;
export const zoneIds = Object.keys(zones).filter((id): id is ZoneId => id in zones);

/** What else there is where a place is. */
export const nearTo = (place: PlaceId): readonly PlaceId[] =>
  zoneIds
    .map((id): readonly PlaceId[] => zones[id])
    .filter((places) => places.includes(place))
    .flatMap((places) => places.filter((other) => other !== place));
