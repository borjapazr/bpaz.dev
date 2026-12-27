/** Metres per second. When somebody comes to see him he hurries, but he does not run. */
const strolls = 0.85;
const hurries = 1.5;
/** Seconds that he stays in his place: the first time, and between one walk and the next. */
const patience = { first: 12, again: 40 } as const;
/** How fast he starts and stops, in parts of a second. */
const softness = 2.6;

export interface Outing {
  /** How far along the way, from his place. */
  readonly metres: number;
  /** From 0, standing, to 1, at his pace. */
  readonly effort: number;
  readonly isOut: boolean;
}

export interface Walk {
  /**
   * `isWatched`: somebody is near. He does not leave, and if he had left he comes back sooner.
   * `canLeave`: who goes with him is ready.
   */
  advance(elapsed: number, isWatched: boolean, canLeave?: boolean): Outing;
}

/** A walk round the square that ends where it began, now and then, when nobody has come to see him. */
export function createWalk(length: number): Walk {
  let waits: number = patience.first;
  let metres = 0;
  let speed = 0;
  let isOut = false;
  return {
    advance(elapsed, isWatched, canLeave = true) {
      if (!isOut) {
        waits = isWatched ? Math.max(waits, patience.first) : waits - elapsed;
        if (waits > 0 || !canLeave) return { metres: 0, effort: 0, isOut };
        isOut = true;
      }
      const left = length - metres;
      const pace = isWatched ? hurries : strolls;
      speed += (pace - speed) * (1 - Math.exp(-elapsed * softness));
      // The last steps are slower, so as to stop at his place and not after it
      speed = Math.min(speed, 0.12 + left * 1.4);
      metres += speed * elapsed;
      if (metres < length) return { metres, effort: Math.min(1, speed / strolls), isOut };
      isOut = false;
      metres = 0;
      speed = 0;
      waits = patience.again;
      return { metres, effort: 0, isOut };
    },
  };
}
