import type { Page } from '@bpaz/contracts';
import { useCallback, useState } from 'react';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import { mapRemote } from '../../shared/stage/map-remote.ts';
import { type Sky, suggest } from '../suggestions.ts';

const wet: ReadonlySet<string> = new Set(['drizzle', 'rain', 'storm']);

/** How the map is, for who is on it. */
function skyNow(): Sky | null {
  const map = mapRemote.look();
  return map && { isNight: map.isNight, isWet: wet.has(map.weather) };
}

/** What Jen offers to who has not asked anything yet, and how to get something else. */
export function useSuggestions(page: Page, asked: readonly string[]) {
  const { jen } = useSiteText();
  const [{ turn, sky }, setMoment] = useState<{ turn: number; sky: Sky | null }>({
    turn: -1,
    sky: null,
  });
  /** Each time that her window opens, or somebody begins again. The first ones are the first ones. */
  const renew = useCallback(() => {
    // It is asked now, and not inside of what follows. React may leave that for when it paints, and then the map does not
    // answer: the whole page went, one time out of many
    const overhead = skyNow();
    setMoment((before) => ({ turn: before.turn + 1, sky: overhead }));
  }, []);
  const suggestions = suggest(jen, page, { turn: Math.max(0, turn), asked, sky });
  return { suggestions, renew };
}
