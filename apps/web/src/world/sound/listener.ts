import type { CameraView } from '@bpaz/map-data';
import type { PerspectiveCamera } from 'three';

import { workAt } from '../domain/life/shed.ts';
import { arcIn } from '../domain/life/welder.ts';
import { earOf } from '../domain/soundscape.ts';
import type { Cinema } from '../scene/camera/film.ts';
import type { Inhabitants } from '../scene/life/inhabitants.ts';
import type { Secrets } from '../scene/life/secrets.ts';
import type { Hours } from '../scene/sky/hours.ts';
import type { startHearing } from './hearing.ts';

interface Options {
  readonly camera: PerspectiveCamera;
  readonly view: () => CameraView;
  readonly isTall: () => boolean;
  readonly calm: boolean;
  readonly hours: Pick<Hours, 'mood' | 'hour'>;
  readonly inhabitants: Pick<Inhabitants, 'festival' | 'isPlaying' | 'cheers'>;
  readonly secrets: Pick<Secrets, 'areFencing' | 'score'>;
  readonly cinema: Pick<Cinema, 'score'>;
}

/** Where the visitor is and what is happening there, for the ear. It is asked some times in each second. */
export function createListener({
  camera,
  view,
  isTall,
  calm,
  hours,
  inhabitants,
  secrets,
  cinema,
}: Options): Parameters<typeof startHearing>[0] {
  return () => {
    const { x, y, z } = earOf(camera.position, view(), isTall());
    const [east, , south] = camera.matrixWorld.elements;
    const { night, rain, wind, mist } = hours.mood;
    // The same clock as the light that is seen
    const isWelding = !calm && workAt(hours.hour, rain) === 'welds';
    return {
      listener: { x, y, z, right: { x: east, z: south } },
      now: {
        night,
        rain,
        wind,
        mist,
        festival: inhabitants.festival,
        band: inhabitants.isPlaying,
        arc: isWelding ? arcIn(performance.now() / 1000) : 0,
        duel: secrets.areFencing,
        cheers: inhabitants.cheers,
      },
      score: cinema.score ?? secrets.score,
    };
  };
}
