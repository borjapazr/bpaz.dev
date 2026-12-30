import { z } from 'zod';

import { whenIdle } from '../../shared/stage/when-idle.ts';
import { onPhone } from '../../shared/ui/on-phone.ts';
import { isSlow, maySpend, neededToOpen, type Network } from '../domain/ahead.ts';
import { worldFile } from '../world-file.ts';

/** See `build/name-map-code.ts`. */
const codeSchema = z.object({ code: z.string().startsWith('/assets/') });

function isNetwork(value: unknown): value is Network {
  return typeof value === 'object' && value !== null;
}
const network = (): Network =>
  'connection' in navigator && isNetwork(navigator.connection) ? navigator.connection : {};

/** Nobody is looking: what is not seen is not in a hurry, and a hidden page does not spend. */
function whenSeen(): Promise<void> {
  return new Promise((resolve) => {
    const look = () => {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', look);
      resolve();
    };
    document.addEventListener('visibilitychange', look);
    look();
  });
}

/**
 * Leaves files in the cache of the browser, one after another and behind everything else that travels. Nothing is run or
 * opened. It stops by itself when the network turns out to be slow, and when `isOver` says so.
 */
export async function bringAhead(files: readonly string[], isOver: () => boolean): Promise<void> {
  for (const file of files) {
    // One at a time is what it is about
    /* eslint-disable no-await-in-loop */
    await whenSeen();
    await whenIdle();
    if (isOver() || !maySpend(network())) return;
    const response = await fetch(file, { priority: 'low' });
    if (!response.ok) return;
    await response.arrayBuffer();
    /* eslint-enable no-await-in-loop */
    const trip = performance.getEntriesByName(response.url).at(-1);
    if (trip instanceof PerformanceResourceTiming && isSlow(trip.transferSize, trip.duration))
      return;
  }
}

/** What the map needs to open: its code, and then its pieces in order. */
export async function bringMapAhead(isOver: () => boolean): Promise<void> {
  try {
    const answer = await fetch('/ahead.json', { priority: 'low' });
    if (!answer.ok) return;
    const { code } = codeSchema.parse(await answer.json());
    await bringAhead([code, ...neededToOpen(onPhone()).map(worldFile)], isOver);
  } catch {
    // It was a favour: without it, the map asks for its things when somebody enters
  }
}
