/** How long a boat stays out of sight before it comes back, in seconds. */
const seaTime = 14;

export interface Voyage {
  /** How long its way is, in metres. */
  readonly length: number;
  readonly speed: number;
}

/**
 * How far a boat has gone after so many seconds. It comes from the open sea, goes back to it and,
 * after a while, comes again. Past the end of its way it is out of sight.
 */
export const sail = (metres: number, { length, speed }: Voyage, seconds: number): number =>
  (metres + speed * seconds) % (length + speed * seaTime);
