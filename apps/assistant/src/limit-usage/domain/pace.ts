export interface PaceLimits {
  /** Calls in a minute, of any kind, for one visitor. */
  readonly perVisitor: number;
  /** And for all of them together: more than this and nobody would be well served. */
  readonly everybody: number;
}

export interface Pace {
  /** Seconds that they have to wait, or 0 if they can come in. */
  knock(visitor: string): number;
}

const minute = 60_000;

/**
 * How often one may call at the door, whatever they come for. It is counted in memory and forgotten each minute, so it
 * cannot grow, and nothing of it is written anywhere. What costs money has its own limits, in `limits.ts`.
 */
export function createPace(
  { perVisitor, everybody }: PaceLimits,
  now: () => number = Date.now,
): Pace {
  let began = Number.NEGATIVE_INFINITY;
  let all = 0;
  const calls = new Map<string, number>();
  return {
    knock(visitor) {
      const time = now();
      if (time - began >= minute) {
        began = time;
        all = 0;
        calls.clear();
      }
      const theirs = (calls.get(visitor) ?? 0) + 1;
      // Whoever is out does not count for the rest: they could leave everybody at the door
      if (theirs > perVisitor || all >= everybody) return Math.ceil((began + minute - time) / 1000);
      all++;
      calls.set(visitor, theirs);
      return 0;
    },
  };
}
