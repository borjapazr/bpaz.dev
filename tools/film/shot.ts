import type { Rig } from './rig.ts';
import type { FilmPage, Opening } from './set.ts';

/** One shot of the film: what is prepared, who presses what, and where the camera is. */
export interface Shot {
  readonly name: string;
  readonly seconds: number;
  readonly path: string;
  readonly opening: Opening;
  /** Before the first frame. The map is complete and the clock is held. */
  readonly prepare?: (film: FilmPage) => Promise<void>;
  /** Before each frame: somebody presses something, or the hour changes. */
  readonly act?: (film: FilmPage, seconds: number, isMoment: IsMoment) => Promise<void>;
  /** How the camera moves over the map. */
  readonly rig?: Rig | ((film: FilmPage) => Promise<Rig>);
  /** What of the page is seen, when what is filmed is the website. */
  readonly page?: readonly Frame[];
  /** How fast the world goes at each second: slower than 1 is slow motion. */
  readonly pace?: (seconds: number) => number;
  /** The part of each frame that the shutter is open for. */
  readonly shutter?: number;
  /** Moments of a page in each frame. More than one leaves a trail, as in the cinema. */
  readonly trail?: number;
  /** The second from which it does. */
  readonly trailFrom?: number;
  /** How much of its way the camera does: on a tall picture everything goes by faster. */
  readonly calm?: number;
  /** Seconds of black after it. */
  readonly dark?: number;
  /** It is on the screen at the same time as the one before. */
  readonly isTogether?: boolean;
  /** On a phone the picture is tall, and this is what changes. Without it, the shot is not in that film. */
  readonly tall?: Partial<
    Pick<
      Shot,
      | 'rig'
      | 'page'
      | 'seconds'
      | 'dark'
      | 'opening'
      | 'calm'
      | 'pace'
      | 'shutter'
      | 'trail'
      | 'trailFrom'
      | 'prepare'
    >
  >;
}
/** Whether this is the frame in which something has to happen. */
export type IsMoment = (second: number) => boolean;

/** A part of the page: its middle, and how much of its width. All of them from 0 to 1. */
export interface Frame {
  readonly at: number;
  readonly x: number;
  readonly y: number;
  readonly wide: number;
}
