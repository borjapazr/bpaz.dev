import type { CameraView } from '@bpaz/map-data';
import {
  type DirectionalLight,
  type HemisphereLight,
  type Material,
  type PerspectiveCamera,
  type Scene,
  Vector3,
} from 'three';

import { onPhone } from '../../../shared/ui/on-phone.ts';
import type { Point3 } from '../../domain/camera.ts';
import { foghornPlace, speaksBetween } from '../../domain/foghorn.ts';
import type { MomentId } from '../../domain/soundscape.ts';
import type { Due } from '../due.ts';
import { lightLetters } from '../materials/letters.ts';
import { loadStreetLight, paintStreetLight } from '../materials/street-light.ts';
import { createBeam } from './beam.ts';
import { createDust, type Dust } from './dust.ts';
import { createFireworks } from './fireworks.ts';
import { createHours, type Hours, type SkyNow } from './hours.ts';
import { createLightning } from './lightning.ts';
import type { Mood } from './moods.ts';
import { createRain } from './rain.ts';
import { createSea } from './sea.ts';
import { createSky } from './sky.ts';

interface Options {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly sun: DirectionalLight;
  readonly ambient: HemisphereLight;
  readonly due: Due;
  readonly calm: boolean;
  readonly isBuilding: boolean;
  /** What is looked at. */
  readonly view: () => CameraView;
  /** Whoever changes with the hour and is not of the sky: who lives there, and the windows. */
  readonly paint: (mood: Mood) => void;
  readonly onSound: (what: MomentId, at: Point3, strength: number) => void;
  readonly onSky: (now: SkyNow) => void;
}

/** The sky, the sea and what falls from above: all that changes with the hour and with the weather. */
export interface Elements {
  readonly hours: Hours;
  readonly dust: Dust;
  /** What the rivers wear. */
  readonly water: Material;
  readonly isNight: () => boolean;
  /** The hour goes on, and the lightning. True when there is another light. `now` is in milliseconds, the rest in seconds. */
  goOn(now: number, passed: number, elapsed: number): boolean;
  /** What moves in each drawing, with the seconds since the last one. `lamp` is how much light the lighthouse has. */
  move(now: number, step: number, lamp: number): void;
  /** The sky is as far from everybody. */
  follow(): void;
  /** For a machine that cannot keep up. */
  simplify(): void;
  /** Fireworks, for a few seconds. */
  celebrate(): void;
}

export function createElements({
  scene,
  camera,
  sun,
  ambient,
  due,
  calm,
  isBuilding,
  view,
  paint,
  onSound,
  onSky,
}: Options): Elements {
  const sky = createSky(isBuilding);
  const sea = createSea(isBuilding);
  const beam = createBeam();
  const rain = createRain(onPhone());
  const lightning = createLightning({
    calm,
    onThunder(at, loud) {
      onSound('thunder', at, loud);
    },
  });
  const dust = createDust();
  const fireworks = createFireworks({
    view,
    onBurst(at, size) {
      onSound('firework', at, Math.min(1, 0.4 + size * 0.12));
    },
  });
  scene.add(sky.mesh, sea.mesh, beam.mesh, rain.lines, lightning.bolt, dust.cloud, fireworks.sky);
  const hours = createHours({
    scene,
    sun,
    ambient,
    painted: [
      sky,
      sea,
      beam,
      rain,
      lightning,
      dust,
      fireworks,
      { paint: paintStreetLight },
      { paint: lightLetters },
      { paint },
    ],
    calm,
    onSky,
  });
  const lookedAt = new Vector3();

  // The streets light up when their picture arrives. Without it they are dark, and that is all
  void (async () => {
    try {
      await loadStreetLight();
      due.picture = true;
    } catch (error) {
      console.warn('The streets stay dark', error);
    }
  })();

  return {
    hours,
    dust,
    water: sea.rivers,
    isNight: () => hours.mood.night > 0.5,
    goOn(now, passed, elapsed) {
      const { changed, shadows } = hours.update(elapsed);
      if (speaksBetween(passed - elapsed, passed, hours.mood.mist))
        onSound('foghorn', foghornPlace, 1);
      if (changed) due.picture = true;
      if (shadows) due.shadows = true;
      if (lightning.move(passed, camera)) {
        const { at, power } = lightning.flash;
        hours.flare(power);
        sky.flare(at, power);
        sea.flare(power);
        due.stir(now);
      }
      return changed;
    },
    move(now, step, lamp) {
      const seconds = now / 1000;
      // Whoever asks for less movement has it still
      beam.move(calm ? 0 : seconds, lamp);
      if (calm) return;
      const { x, y, z } = view();
      sky.move(seconds);
      rain.move(seconds, camera.position, lookedAt.set(x, y, z));
      sea.move(seconds);
      if (dust.move(seconds)) due.picture = true;
      if (fireworks.move(step, seconds)) due.stir(now);
    },
    follow() {
      sky.mesh.position.copy(camera.position);
    },
    simplify() {
      sky.simplify();
    },
    celebrate() {
      fireworks.begin();
    },
  };
}
