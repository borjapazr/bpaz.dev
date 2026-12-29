import type { VisitStep, VisitStop } from '@bpaz/content';
import type { PlaceId } from '@bpaz/contracts';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useState } from 'react';

import { useLocale } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { again } from '../../shared/stage/again.ts';

/** How they go from what they are looking at to somewhere else on the map, and what they leave half done. */
export function useWays(place: PlaceId | undefined, visit: VisitStep | null, onLeave: () => void) {
  const locale = useLocale();
  const navigate = useNavigate();
  /** Where they left the guided visit, to look at something else. */
  const [paused, setPaused] = useState<VisitStop | null>(null);

  /** To a place, or to the whole map. */
  const open = useCallback(
    (id: PlaceId | undefined) => {
      onLeave();
      // They are there, and have gone for a walk: the address does not change, and the camera comes back
      if (id !== undefined && id === place) again.ask();
      if (visit) setPaused(visit.place);
      void navigate({
        to: '/$locale/world/{-$place}',
        params: id ? { locale, place: id } : wholeMap(locale),
        search: {},
        resetScroll: false,
      });
    },
    [locale, navigate, onLeave, place, visit],
  );
  const resume = useCallback(() => {
    setPaused(null);
  }, []);
  return { open, paused, resume };
}
