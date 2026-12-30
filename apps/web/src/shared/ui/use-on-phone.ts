import { useSyncExternalStore } from 'react';

import { onPhone, phone } from './on-phone.ts';

function follow(tell: () => void): () => void {
  const screen = matchMedia(phone);
  screen.addEventListener('change', tell);
  return () => {
    screen.removeEventListener('change', tell);
  };
}

/** For what is open in one way or the other: a phone may be turned while it is being used. */
export function useOnPhone(): boolean {
  return useSyncExternalStore(follow, onPhone, () => false);
}
