import type { MapMove, WeatherId } from '@bpaz/contracts';

/** What can be asked of the map from outside it. Going to a place is not here: that is an address. */
export type MapWish = { readonly move: MapMove } | { readonly fireworks: true };

/** What is on the map now, for who cannot see it. */
export interface MapState {
  readonly hour: string;
  readonly isNight: boolean;
  readonly weather: WeatherId;
  readonly secretsFound: number;
}

let holder: ((wish: MapWish) => void) | null = null;
let state: (() => MapState | null) | null = null;
let waiting: MapWish[] = [];

/**
 * The map and Jen do not know each other. What she asks for waits here until there is a map: it may be
 * still on its way, because she has just taken the visitor to it.
 */
export const mapRemote = {
  ask(wish: MapWish): void {
    if (holder) holder(wish);
    else waiting.push(wish);
  },
  look: (): MapState | null => state?.() ?? null,
  /** The map is here, and takes what was waiting. The returned function says that it has gone. */
  hold(next: (wish: MapWish) => void, look: () => MapState | null): () => void {
    holder = next;
    state = look;
    for (const wish of waiting) next(wish);
    waiting = [];
    return () => {
      if (holder !== next) return;
      holder = null;
      state = null;
    };
  },
};
