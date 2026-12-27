import type { CameraView } from '@bpaz/map-data';

import type { Point3 } from '../domain/camera.ts';
import type { SkyChoice } from './hours.ts';

/**
 * What a film needs and a visitor does not: the camera anywhere, with no limits, and pressing things
 * wherever they are. Only while working: the built site does not have it. See `tools/film`.
 */
export interface FilmSet {
  look(view: CameraView): void;
  /** Any hour, and not only the four of the menu. */
  sky(choice: SkyChoice): void;
  /** Presses what is at a point of the map. False when there is nothing. */
  press(at: Point3): boolean;
}

export function openFilmSet(set: FilmSet): void {
  Object.assign(globalThis, { filmSet: set });
}
