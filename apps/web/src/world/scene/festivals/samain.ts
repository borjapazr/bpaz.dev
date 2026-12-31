import { pumpkins } from '@bpaz/map-data';
import {
  Color,
  DoubleSide,
  InstancedMesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
} from 'three';

import type { HeightMap } from '../../domain/height-map.ts';
import { loadModel } from '../land/load-layer.ts';
import { type Moving, shapeOf } from '../life/moving.ts';

const candle = new Color('#ffb04a');

/** Pumpkins with a face round the square. By day it is a hole, and at night there is a candle in it. */
export async function createSamain(ground: HeightMap): Promise<Moving> {
  const file = await loadModel('samain');
  const face = new MeshBasicMaterial({ color: '#2a1206', side: DoubleSide });
  const bodies = new InstancedMesh(
    shapeOf(file, 'move_pumpkin'),
    new MeshLambertMaterial({ vertexColors: true }),
    pumpkins.length,
  );
  const faces = new InstancedMesh(shapeOf(file, 'move_face'), face, pumpkins.length);
  bodies.castShadow = true;
  const one = new Object3D();
  for (const [index, [x, z, turn, size]] of pumpkins.entries()) {
    one.position.set(x, ground.at(x, z) - 0.01, z);
    one.rotation.y = turn;
    one.scale.setScalar(size);
    one.updateMatrix();
    for (const mesh of [bodies, faces]) mesh.setMatrixAt(index, one.matrix);
  }
  let night = 0;
  return {
    objects: [bodies, faces],
    paint(mood) {
      ({ night } = mood);
      face.color.set('#2a1206').lerp(candle, night);
    },
    move(_elapsed, seconds) {
      const flicker = 0.86 + 0.14 * Math.sin(seconds * 7) * Math.sin(seconds * 4.3);
      face.color.set('#2a1206').lerp(candle, night * flicker);
    },
  };
}
