import type { Action } from '@bpaz/contracts';

import { isInTheWorld } from './address-of-action.ts';

/** With the map in front, these change what is seen and take nobody anywhere. */
const onTheSpot = new Set<Action['type']>(['move-map', 'celebrate', 'set-sky', 'follow-tour']);

interface Situation {
  readonly pathname: string;
  /** Said in so many words, as "take me to Vigo": it is not something that she has thought of. */
  readonly isOrder: boolean;
}

/**
 * What Jen does without waiting for a press. Somebody who is reading and asks a question does not want to find
 * themselves somewhere else, and least of all inside the map: that is a button, and they press it or not. Whoever is
 * already on the map and says where they want to go is taken there.
 */
export function isDoneByHerself(action: Action, { pathname, isOrder }: Situation): boolean {
  if (action.type === 'set-theme' || action.type === 'set-language') return true;
  if (!isInTheWorld(pathname)) return false;
  return (
    onTheSpot.has(action.type) ||
    (isOrder && action.type !== 'open-page' && action.type !== 'open-article')
  );
}
