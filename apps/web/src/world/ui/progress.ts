import { useSyncExternalStore } from 'react';

import { useSiteText } from '../../shared/i18n/use-locale.ts';

let percent = 0;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * How much of the country is here. It changes fifty times while the map is built, when there is not a moment to spare, so
 * only who writes the number is told, and not the whole page.
 */
export function setProgress(next: number): void {
  if (next === percent) return;
  percent = next;
  for (const listener of listeners) listener();
}

const networkChanges = ['online', 'offline'] as const;
function followTheNetwork(tell: () => void): () => void {
  for (const change of networkChanges) addEventListener(change, tell);
  return () => {
    for (const change of networkChanges) removeEventListener(change, tell);
  };
}

/**
 * The number, and how it is said. The last look has no number: nobody knows how long it is. And without a network it
 * would be always the same one, so it says why it has stopped.
 */
export function useProgress(): Readonly<{ percent: number; words: string }> {
  const { loading, almost, waiting } = useSiteText().world;
  const hasNetwork = useSyncExternalStore(
    followTheNetwork,
    () => navigator.onLine,
    () => true,
  );
  const now = useSyncExternalStore(
    subscribe,
    () => percent,
    () => 0,
  );
  if (now === 100) return { percent: now, words: almost };
  return { percent: now, words: hasNetwork ? loading(now) : waiting };
}
