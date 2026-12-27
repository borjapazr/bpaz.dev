import type { Point3 } from '../../domain/camera.ts';
import type { Toy } from '../toys.ts';
import type { Moving } from './moving.ts';

/** Something that some film left on the map. It waits for a press, and then it goes back to its place. */
export interface Wink extends Moving {
  readonly toys: readonly Toy[];
  /** Who of them is on the road, if anybody. */
  onFoot?(): readonly Point3[];
}

export interface WinkOptions {
  readonly isStill: boolean;
  /** Whether a point is on the screen, with nothing of the page over it. */
  readonly isSeen: (at: Point3) => boolean;
  readonly eye: () => Point3;
  readonly onTouch: (saying: number) => void;
  readonly onSound: (
    what: 'stone' | 'roar' | 'step' | 'shoot' | 'kick',
    at: Point3,
    strength: number,
  ) => void;
  readonly onDust: (at: Point3, strength: number) => void;
}
