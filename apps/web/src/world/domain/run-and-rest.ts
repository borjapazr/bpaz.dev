export interface Laps {
  /** Metres of a lap. */
  readonly lap: number;
  /** Metres per second. */
  readonly speed: number;
  /** Seconds to reach that speed, and to stop. */
  readonly start: number;
  /** Seconds of rest before each lap. */
  readonly rest: number;
}

/** Where somebody is who rests, runs a lap and rests again, and how fast: from 0 to 1. */
export function runAndRest(
  seconds: number,
  { lap, speed, start, rest }: Laps,
): { distance: number; effort: number } {
  const running = lap / speed + start;
  const time = (seconds % (running + rest)) - rest;
  const left = running - time;
  if (time <= 0) return { distance: 0, effort: 0 };
  if (time < start) return { distance: (speed * time ** 2) / (2 * start), effort: time / start };
  if (left < start) {
    return { distance: lap - (speed * left ** 2) / (2 * start), effort: left / start };
  }
  return { distance: speed * (time - start / 2), effort: 1 };
}
