import { type Group as File, DoubleSide, Group, Mesh, MeshLambertMaterial } from 'three';

import { trasnoAt } from '../../domain/life/trasno.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import { hinge } from './hinge.ts';
import { shapeOf } from './moving.ts';

/** Where his neck and his left shoulder are: `art/pieces/night.py` has the same numbers. */
const neck = [0, 0.352, 0] as const;
const shoulder = [0.078, 0.318, 0] as const;
const size = 1.15;

/** Red cap, a hole in his left hand and one leg shorter than the other. He looks at whoever has found him. */
export function createTrasno(file: File) {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [streetLight]);
  const group = new Group();
  group.scale.setScalar(size);
  for (const name of ['move_trasno', 'move_trasno-head', 'move_trasno-arm']) {
    const part = new Mesh(shapeOf(file, name), skin);
    part.name = name;
    group.add(part);
  }
  group.updateWorldMatrix(true, true);
  const head = hinge(group, neck, 'move_trasno-head');
  const arm = hinge(group, shoulder, 'move_trasno-arm');
  return {
    group,
    live(seconds: number): void {
      const { yaw, pitch, roll, hand, waves, limps } = trasnoAt(seconds);
      group.rotation.z = limps;
      head.rotation.set(pitch, yaw, roll);
      // He was modelled with it up. The rest of the time it hangs
      arm.rotation.set(0, 0, -1.25 * (1 - hand) + waves * 0.2);
    },
  };
}
