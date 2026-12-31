import type { Point3 } from './camera.ts';

/** When nobody can see its light the lighthouse speaks, and between one time and the next there is only the sea. */
const every = 34;
/** From here on the fog is thick enough. */
const thick = 0.4;

export const foghornPlace: Point3 = { x: -55.3, y: 11, z: 10 };

/** Whether it speaks between two moments, in seconds, with so much fog from 0 to 1. */
export const speaksBetween = (before: number, now: number, mist: number): boolean =>
  mist > thick && Math.floor(before / every) !== Math.floor(now / every);
