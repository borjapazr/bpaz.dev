import type { PlaceId } from '@bpaz/contracts';

/** Ready-made routes. The first one is a life in order; the second, a visit for who has a minute. */
export const tours = {
  career: ['frades', 'vigo', 'santiago', 'arteixo', 'ordes'],
  best: ['lighthouse', 'santiago', 'borja', 'horreo', 'antenna', 'furancho'],
} as const satisfies Record<string, readonly PlaceId[]>;
