import type { Shot } from './shot.ts';
import { shots } from './shots.ts';

export interface Cut extends Pick<Shot, 'name' | 'seconds'> {
  /** The second of the film in which it begins. */
  readonly at: number;
}

/** When each shot begins, one after another, with the seconds of black that some leave behind. */
export function timelineOf(film: readonly Shot[]): { cuts: readonly Cut[]; end: number } {
  const cuts: Cut[] = [];
  let end = 0;
  for (const { name, seconds, dark = 0, isTogether = false } of film) {
    const at = isTogether ? (cuts.at(-1)?.at ?? 0) : end;
    cuts.push({ name, seconds, at });
    end = Math.max(end, at + seconds + dark);
  }
  return { cuts, end };
}

/** The film for phones: fewer shots, and some of them shorter. */
export const tallShots: readonly Shot[] = shots.flatMap((shot) =>
  shot.tall ? [Object.assign({}, shot, shot.tall)] : [],
);
