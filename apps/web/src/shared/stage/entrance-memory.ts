const key = 'entrance';
const seen = 'seen';

/** The entrance is long and beautiful once. After that, the world is already there. */
export const entranceMemory = {
  /** Whether it has to be shown: the first time, and never to who asks for less movement. */
  isDue(): boolean {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      return localStorage.getItem(key) !== seen;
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
