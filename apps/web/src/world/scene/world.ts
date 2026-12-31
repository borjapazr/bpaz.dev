import type { BuilderPose } from '../domain/entrance/builder-paths.ts';
import type { FlyingLetter, LetterRoom } from '../domain/entrance/flying-letters.ts';
import type { Goal } from '../domain/goal.ts';
import type { Drawing } from './entrance.ts';
import type { SkyChoice, SkyNow } from './sky/hours.ts';

/** `lost` is when the device has needed the memory of the map twice in a row: it comes back if somebody asks for it. */
export type WorldState = 'loading' | 'ready' | 'complete' | 'failed' | 'lost';

/** What the entrance needs from the page. */
export interface Building {
  readonly hour: number;
  readonly drawing: Drawing;
  readonly letters: readonly LetterRoom[];
  readonly onBuilders: (poses: readonly BuilderPose[], letters: readonly FlyingLetter[]) => void;
  readonly onBuilt: () => void;
}

/** Pixels of the canvas that something else covers, on each side. */
export interface Cover {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  /** All that the card takes of its side, also when it is short and the map is looked at as if it took less. */
  readonly beside: number;
}

/** What the compass can ask for. */
export interface Steering {
  turn(azimuth: number, elevation: number): void;
  faceNorth(): void;
  /** From 0, the whole map, to 1, at the door of a house. */
  zoomTo(zoom: number): void;
  lookAt(x: number, z: number): void;
  /** From the side to straight from above, and back. */
  flip(): void;
  /** So many times farther. Less than one is nearer. */
  zoomBy(times: number): void;
  readonly isFromAbove: boolean;
}

export interface World {
  readonly steering: Steering;
  /** Another hour or another weather. With null, the ones of Galicia now. */
  chooseSky(choice: Partial<SkyChoice>): void;
  /** What sky it is. Null while there is no map. */
  readonly sky: SkyNow | null;
  /** Gets to the end of the entrance at once. */
  skip(): void;
  /** Without a goal, to the whole map: it is what every button that leads there says. */
  goTo(goal: Goal | undefined): void;
  goToOverview(): void;
  cover(cover: Cover): void;
  /** Turns the sound on or off. If nobody has pressed anything yet, it begins with the first press. */
  listen(isOn: boolean): void;
  /** Fireworks for a few seconds, over whatever the visitor is looking at. */
  celebrate(): void;
  /** Somebody has found something for the first time, and it has no music of its own. */
  chime(): void;
  stop(): void;
}

const nothing = () => {};
/** What a page has when its browser cannot draw the map. */
export const noWorld: World = {
  steering: {
    turn: nothing,
    faceNorth: nothing,
    zoomTo: nothing,
    lookAt: nothing,
    flip: nothing,
    zoomBy: nothing,
    isFromAbove: false,
  },
  chooseSky: nothing,
  sky: null,
  skip: nothing,
  goTo: nothing,
  goToOverview: nothing,
  cover: nothing,
  listen: nothing,
  celebrate: nothing,
  chime: nothing,
  stop: nothing,
};
