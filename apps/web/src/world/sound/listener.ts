import type { CameraView } from '@bpaz/map-data';
import type { PerspectiveCamera } from 'three';

import { cameraPosition } from '../domain/camera.ts';
import { meadow } from '../domain/life/game.ts';
import { workAt } from '../domain/life/shed.ts';
import { arcIn } from '../domain/life/welder.ts';
import { earOf, type Listener } from '../domain/listening.ts';
import { at, moments } from '../domain/soundscape.ts';
import type { Cinema } from '../scene/camera/film.ts';
import type { Inhabitants } from '../scene/life/inhabitants.ts';
import type { Secrets } from '../scene/life/secrets.ts';
import type { Hours } from '../scene/sky/hours.ts';
import type { startHearing } from './hearing.ts';

interface Options {
  readonly camera: PerspectiveCamera;
  readonly view: () => CameraView;
  /** Where the camera is going: once it stops, it is the same. */
  readonly goal: () => CameraView;
  readonly isTall: () => boolean;
  readonly calm: boolean;
  readonly hours: Pick<Hours, 'mood' | 'hour'>;
  readonly inhabitants: Pick<Inhabitants, 'festival' | 'isPlaying' | 'cheers'>;
  readonly secrets: Pick<Secrets, 'areFencing' | 'scores'>;
  readonly cinema: Pick<Cinema, 'score'>;
}

/** The two brothers with their swords, with music or without it. */
const duel = at(meadow.x, meadow.y + 0.7, meadow.z, moments.clash);

/** Where the visitor is and what is happening there, for the ear. It is asked some times in each second. */
export function createListener({
  camera,
  view,
  goal,
  isTall,
  calm,
  hours,
  inhabitants,
  secrets,
  cinema,
}: Options): Parameters<typeof startHearing>[0] {
  return () => {
    const [east, , south] = camera.matrixWorld.elements;
    const right = { x: east, z: south };
    const [from, to] = [view(), goal()];
    const next: Listener | null =
      from === to ? null : { ...earOf(cameraPosition(to), to, isTall()), right, looks: to };
    const { night, rain, wind } = hours.mood;
    // The same clock as the light that is seen
    const isWelding = !calm && workAt(hours.hour, rain) === 'welds';
    const scores = cinema.score ? [cinema.score] : secrets.scores;
    return {
      listener: { ...earOf(camera.position, from, isTall()), right, looks: from },
      next,
      now: {
        night,
        rain,
        wind,
        festival: inhabitants.festival,
        band: inhabitants.isPlaying,
        arc: isWelding ? arcIn(performance.now() / 1000) : null,
        scenes: [
          ...scores.flatMap((score) => score.from ?? []),
          ...(secrets.areFencing ? [duel] : []),
        ],
        cheers: inhabitants.cheers,
      },
      scores,
    };
  };
}
