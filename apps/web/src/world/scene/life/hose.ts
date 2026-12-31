import {
  CatmullRomCurve3,
  DynamicDrawUsage,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { hoseEnd, hosePlace } from '../../domain/life/brothers.ts';
import { roams } from '../camera/lookout.ts';

const drops = 240;
/** Metres per second of the water when it leaves the hose. */
const jet = { up: 4.3, ahead: 2.9, gravity: 9.8 } as const;

/** Water from the hose, drop by drop: they go up, and they come down where they have to. */
export function createWater() {
  const mesh = new InstancedMesh(
    // As long as they are fast: at this pace, a drop is a line
    new SphereGeometry(0.0068, 5, 4),
    new MeshBasicMaterial({ color: '#e4f3ff', transparent: true, opacity: 0.62 }),
    drops,
  );
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  roams(mesh);
  const place = new Object3D();
  const [flies, upwards] = [new Vector3(), new Vector3(0, 1, 0)];
  /** Where each one was thrown to. The jet sways, and the drops in the air do not know. */
  const ways = new Float32Array(drops);
  const last = new Float32Array(drops).fill(1);
  return {
    mesh,
    move(from: Point3, turn: number, seconds: number, ground: number): void {
      const high = from.y - ground;
      const lasts = (jet.up + Math.sqrt(jet.up ** 2 + 2 * jet.gravity * high)) / jet.gravity;
      for (let index = 0; index < drops; index++) {
        const part = (seconds / lasts + index / drops) % 1;
        // It has just left again, towards where he points now
        if (part < (last[index] ?? 1)) ways[index] = turn;
        last[index] = part;
        const time = part * lasts;
        const own = Math.sin(index * 12.9898) * 43758.5453;
        const loose = own - Math.floor(own) - 0.5;
        const way = (ways[index] ?? turn) + loose * 0.16;
        const ahead = jet.ahead + loose * 0.5;
        const far = ahead * time;
        place.position.set(
          from.x + Math.sin(way) * far,
          from.y + (jet.up + loose * 0.35) * time - (jet.gravity / 2) * time ** 2,
          from.z + Math.cos(way) * far,
        );
        flies.set(
          Math.sin(way) * ahead,
          jet.up + loose * 0.35 - jet.gravity * time,
          Math.cos(way) * ahead,
        );
        place.scale.set(1 + part * 0.7, 2 + flies.length() * 0.75, 1 + part * 0.7);
        place.quaternion.setFromUnitVectors(upwards, flies.normalize());
        place.updateMatrix();
        mesh.setMatrixAt(index, place.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** From where it lies on the cement to the hands of who has found it. */
/** From the ground to his hands, counted from his feet. */
const bends = [
  [1.1, 0.03, 0.28],
  [0.6, 0.03, -0.12],
  [0.1, 0.29, -0.17],
  [-0.05, 0.64, 0.23],
] as const;

export function createHose(): Mesh {
  const shape = new TubeGeometry(
    new CatmullRomCurve3([
      new Vector3(hoseEnd.x, hoseEnd.y + 0.015, hoseEnd.z),
      ...bends.map(([x, y, z]) => new Vector3(hosePlace.x + x, hosePlace.y + y, hosePlace.z + z)),
    ]),
    30,
    0.017,
    6,
  );
  return new Mesh(shape, new MeshLambertMaterial({ color: '#e8c22a' }));
}
