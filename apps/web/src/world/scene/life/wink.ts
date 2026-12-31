import type { Point3 } from '../../domain/camera.ts';
import type { Haste } from '../../domain/life/fleet.ts';
import type { WhoIsIn } from '../../domain/life/sea-creatures.ts';
import type { Film } from '../camera/film.ts';
import type { Moving } from './moving.ts';
import type { Toy } from './toys.ts';

/** Something that some film left on the map. It waits for a press, and then it goes back to its place. */
export interface Wink extends Moving {
  readonly toys: readonly Toy[];
  /** Who of them is on the road, if anybody. */
  onFoot?(): readonly Point3[];
  /** Where it is going to be on the water, for the others to make way. */
  readonly afloatIn?: WhoIsIn;
}

export interface WinkOptions {
  readonly isStill: boolean;
  /** Whether a point is on the screen, with nothing of the page over it. */
  readonly isSeen: (at: Point3) => boolean;
  readonly eye: () => Point3;
  /** Where the boats of the ría will be, so many seconds from now. */
  readonly boatsIn: WhoIsIn;
  /** And whoever else floats: the ones that somebody has woken up. */
  readonly othersIn: WhoIsIn;
  /** A boat leaves now, and it does not wait: the others make way. */
  readonly onLeave: (boatIn: WhoIsIn, haste: Haste) => void;
  readonly onTouch: (saying: number) => void;
  readonly onSound: (
    what:
      | 'stone'
      | 'roar'
      | 'step'
      | 'shoot'
      | 'kick'
      | 'outboards'
      | 'splash'
      | 'rumble'
      | 'firework'
      | 'sails',
    at: Point3,
    strength: number,
  ) => void;
  /** What is about to be heard, for it to be here in time. */
  readonly onBegin: (...sounds: readonly ('rumble' | 'sails' | 'splash')[]) => void;
  readonly onDust: (at: Point3, strength: number) => void;
  /** It has left the place where its shadow is, or it is back: the ones of the map are old. */
  readonly onShadow: () => void;
  /** Its scene begins, in front of whoever has pressed it: it has music of its own. */
  readonly onScene: () => void;
  /** Something has begun that the camera should follow. */
  readonly onFilm: (film: Film) => void;
}
