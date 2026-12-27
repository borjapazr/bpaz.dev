import { DoubleSide, Group, Mesh, MeshLambertMaterial, type Vector3 } from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { extendMaterial } from '../extend-material.ts';
import { loadModel } from '../load-layer.ts';
import { streetLight } from '../street-light.ts';
import type { Moving } from './moving.ts';

/** From how near somebody could tell that there is somebody. Until then, they do not travel. */
const reach = 90;

export interface AtTheDoor<Pose> {
  readonly file: string;
  readonly place: Point3 & { readonly turn: number };
  readonly size: number;
  /** Hangs each part from its joint, and says how to put them in a pose. */
  readonly assemble: (parts: Group) => (pose: Pose, elapsed: number) => void;
  /** What they do at a moment, for an eye that is at so many metres. */
  readonly poseAt: (seconds: number, eye: Vector3) => Pose;
  readonly isOut?: (weather: { readonly night: number; readonly rain: number }) => boolean;
}

/**
 * Somebody who is always at their door: they breathe and look, and they do not go anywhere. Their file
 * travels when somebody comes to the village.
 */
export function createAtTheDoor<Pose>(
  { file, place, size, assemble, poseAt, isOut }: AtTheDoor<Pose>,
  eye: () => Vector3,
  isStill: boolean,
  onArrival: () => void,
): Moving {
  const whole = new Group();
  whole.name = file;
  whole.position.set(place.x, place.y, place.z);
  whole.rotation.y = place.turn;
  whole.scale.setScalar(size);
  let put: ReturnType<typeof assemble> | null = null;
  let isComing = false;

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
      put(poseAt(0, eye()), 1);
      onArrival();
    } catch (error) {
      console.warn(`The map goes on without the ${file}`, error);
    }
  }
  return {
    objects: [whole],
    paint({ night, rain }) {
      whole.visible = isOut?.({ night, rain }) ?? true;
    },
    move(elapsed, seconds) {
      const from = eye();
      if (put) {
        if (!isStill) put(poseAt(seconds, from), elapsed);
        return;
      }
      const away = Math.hypot(from.x - place.x, from.y - place.y, from.z - place.z);
      if (!isComing && away < reach) void come();
    },
  };
}
