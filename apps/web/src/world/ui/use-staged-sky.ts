import type { MomentOfDay, SecretId, WeatherId } from '@bpaz/contracts';
import { type RefObject, useCallback, useEffect, useRef } from 'react';

import { skyFor } from '../domain/needed-sky.ts';
import type { SkyChoice, SkyNow } from '../scene/hours.ts';
import type { World } from '../scene/run-world.ts';

interface Stage {
  readonly isHere: boolean;
  /** The guided visit is going on: each stop has its hour. */
  readonly isVisit: boolean;
  readonly secret: SecretId | null;
  /** On the day of a festival, the map has its hour, and it knows how to come back: `inhabitants.goToDay`. */
  readonly isFestival: boolean;
  /** What the address says, and nobody discusses it. */
  readonly moment: MomentOfDay | undefined;
  readonly weather: WeatherId | undefined;
}

export type ChooseSky = (choice: Partial<SkyChoice>) => void;

/**
 * The sky, when something needs another one. It changes only what has to change, and afterwards the map goes back to what
 * the visitor had: the hour of Galicia, or the one that they had chosen. Returns how a visitor chooses.
 */
export function useStagedSky(
  world: RefObject<World | null>,
  { isHere, isVisit, secret, isFestival, moment, weather }: Stage,
): ChooseSky {
  /** What they had when it began. */
  const own = useRef<SkyNow['chosen'] | null>(null);

  useEffect(() => {
    const map = world.current;
    if (!isHere || !map || isFestival) return;
    if (own.current) map.chooseSky(own.current);
    own.current = isVisit || secret ? (own.current ?? map.sky?.chosen ?? null) : null;
    const needed = secret && map.sky ? skyFor(secret, map.sky) : {};
    const asked = {
      ...needed,
      ...(moment ? { moment } : {}),
      ...(weather ? { weather } : {}),
    };
    if (Object.keys(asked).length > 0) map.chooseSky(asked);
  }, [world, isHere, isVisit, secret, isFestival, moment, weather]);

  return useCallback(
    (choice) => {
      // Who chooses while they look at something wants it for later too
      if (own.current) own.current = { ...own.current, ...choice };
      world.current?.chooseSky(choice);
    },
    [world],
  );
}
