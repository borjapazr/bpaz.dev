/** Seconds between one firework and the next, and how long the party is. */
const between = 0.36;
const lasts = 12;

export interface Party {
  /** Begins, or goes on for longer. */
  begin(seconds?: number): void;
  /** How many fireworks go up now. */
  move(elapsed: number): number;
}

/** Fireworks one after another for a while, not all at once. */
export function createParty(): Party {
  let left = 0;
  let wait = 0;
  return {
    begin(seconds = lasts) {
      left = Math.max(left, seconds);
      wait = 0;
    },
    move(elapsed) {
      if (left <= 0) return 0;
      left -= elapsed;
      wait -= elapsed;
      let up = 0;
      // On a slow machine more than one may be due, but never a whole box of them
      while (wait <= 0 && up < 2) {
        wait += between;
        up++;
      }
      if (wait <= 0) wait = between;
      return up;
    },
  };
}
