import { isCalm } from '../ui/is-calm.ts';
import { inHand } from '../ui/on-phone.ts';

const key = 'entrance';
const seen = 'seen';
/** The trailer for phones begins with it. Only whoever films can ask for it, and nothing of this is published. */
const filmed = 'filmed';

/**
 * The entrance is long and beautiful once. After that, the world is already there. In a hand it always is: there it was
 * twelve seconds before anything could be moved, and a hundred and fifty megabytes more just when there is least room.
 */
export const entranceMemory = {
  /** Whether it has to be shown: the first time on a computer, and never to who asks for less movement. */
  isDue(): boolean {
    if (isCalm()) return false;
    try {
      const kept = localStorage.getItem(key);
      if (import.meta.env.DEV && kept === filmed) return true;
      return kept !== seen && !inHand();
    } catch {
      // Without memory it would be shown every time
      return false;
    }
  },
  keep(): void {
    try {
      localStorage.setItem(key, seen);
    } catch {
      // Then it was the only time anyway
    }
  },
};
