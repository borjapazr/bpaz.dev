import type { PlaceId } from '@bpaz/contracts';
import { DoubleSide, Group, Mesh, MeshLambertMaterial, type Vector3 } from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { loadModel } from '../land/load-layer.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import type { Moving } from './moving.ts';
import { roundToy, type Toy, toyWhile } from './toys.ts';

/** From how near somebody could tell that there is somebody. Until then, they do not travel. */
const reach = 90;
/** And from farther than this they are five dots that nobody could tell from a stone. They are twelve drawings each. */
const outOfSight = 150;

/** What it is like outside, for who does one thing or another. */
export interface Outside {
  readonly hour: number;
  readonly rain: number;
  /** Seconds since somebody pressed them. Infinity, if nobody has. */
  readonly sinceTouched: number;
}

export interface AtTheDoor<Pose> {
  readonly file: string;
  readonly place: Point3 & { readonly turn: number };
  /** Where they are seen, for who walks: then the place is the origin of the map. */
  readonly around?: Point3;
  readonly size: number;
  /** Hangs each part from its joint, and says how to put them in a pose. */
  readonly assemble: (parts: Group) => (pose: Pose, elapsed: number) => void;
  /** What they do at a moment, for an eye that is at so many metres. */
  readonly poseAt: (seconds: number, eye: Vector3, outside: Outside) => Pose;
  readonly isOut?: (weather: { readonly night: number; readonly rain: number }) => boolean;
  /** Where they are to be pressed, how big that is, and the place that tells who they are. */
  readonly answers?: {
    readonly at: (pose: Pose) => Point3 | null;
    readonly radius: number;
    readonly opens?: PlaceId;
  };
}

interface Options {
  readonly eye: () => Vector3;
  readonly hour: () => number;
  readonly isStill: boolean;
  readonly join: (somebody: Group) => void;
  readonly onArrival: () => void;
  readonly onTouch: (opens: PlaceId | undefined) => void;
}

export interface Neighbour extends Moving {
  readonly toys: readonly Toy[];
}

/**
 * Somebody who is always at their door: they breathe and look, and they do not go anywhere. Their file
 * travels when somebody comes to the village.
 */
export function createAtTheDoor<Pose>(
  { file, place, around = place, size, assemble, poseAt, isOut, answers }: AtTheDoor<Pose>,
  { eye, hour, isStill, join, onArrival, onTouch }: Options,
): Neighbour {
  const whole = new Group();
  whole.name = file;
  whole.position.set(place.x, place.y, place.z);
  whole.rotation.y = place.turn;
  whole.scale.setScalar(size);
  let put: ReturnType<typeof assemble> | null = null;
  let pose: Pose | null = null;
  let isComing = false;
  let raining = 0;
  let isOutside = true;
  let sinceTouched = Infinity;
  const isWhere = () => (pose === null ? null : (answers?.at(pose) ?? null));

  function take(seconds: number, elapsed: number): void {
    pose = poseAt(seconds, eye(), { hour: hour(), rain: raining, sinceTouched });
    put?.(pose, elapsed);
  }

  async function come(): Promise<void> {
    isComing = true;
    try {
      const parts = await loadModel(file);
      const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
      extendMaterial(skin, [streetLight]);
      parts.traverse((one) => {
        if (one instanceof Mesh) one.material = skin;
        one.castShadow = true;
      });
      whole.add(parts);
      put = assemble(parts);
      take(0, 1);
      join(whole);
      onArrival();
    } catch (error) {
      console.warn(`The map goes on without the ${file}`, error);
    }
  }
  /** Whether they are seen from here, and if it is time that they come. */
  function look(): void {
    const from = eye();
    const away = Math.hypot(from.x - around.x, from.y - around.y, from.z - around.z);
    whole.visible = isOutside && away < outOfSight;
    if (!isComing && away < reach) void come();
  }

  return {
    objects: [whole],
    toys: answers
      ? [
          toyWhile(
            () => whole.visible && isWhere() !== null,
            roundToy(
              () => isWhere() ?? around,
              answers.radius,
              () => {
                sinceTouched = 0;
                onTouch(answers.opens);
              },
            ),
          ),
        ]
      : [],
    paint({ night, rain }) {
      raining = rain;
      isOutside = isOut?.({ night, rain }) ?? true;
      // For who asks for less movement nobody moves, and this is the first thing that they are told
      if (isStill) look();
    },
    move(elapsed, seconds) {
      sinceTouched += elapsed;
      look();
      if (put && whole.visible && !isStill) take(seconds, elapsed);
    },
    look,
  };
}
