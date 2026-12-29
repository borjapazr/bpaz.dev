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

/** The number, and how it is said. The last look has no number: nobody knows how long it is. */
export function useProgress(): Readonly<{ percent: number; words: string }> {
  const { loading, almost } = useSiteText().world;
  const now = useSyncExternalStore(
    subscribe,
    () => percent,
    () => 0,
  );
  return { percent: now, words: now < 100 ? loading(now) : almost };
}
