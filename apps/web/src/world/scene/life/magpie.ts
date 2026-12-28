import { DoubleSide, Group, Mesh, MeshLambertMaterial, Vector3 } from 'three';

import type { BikePose } from '../../domain/life/ride.ts';
import { extendMaterial } from '../extend-material.ts';
import { streetLight } from '../street-light.ts';
import { shapeOf } from './moving.ts';

/** From where she comes, and to where she goes when she has seen enough. */
const fromAfar = new Vector3(-9, 7, 6);

/** A magpie that flies. On the map there is one who knows the way to everywhere. */
export function createMagpie(file: Group) {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [streetLight]);
  const group = new Group();
  group.name = 'magpie';
  const wings = [1, -1].map((side) => {
    const wing = new Mesh(shapeOf(file, 'move_magpie-wing'), skin);
    // The one of the model is the left one, and the other one is its reflection
    wing.scale.z = side;
    group.add(wing);
    return { wing, side };
  });
  group.add(new Mesh(shapeOf(file, 'move_magpie'), skin));
  group.scale.setScalar(1.15);
  const aside = new Vector3();
  return {
    group,
    /** Next to somebody who flies worse than her: from 0, far away, to 1, there. */
    follow({ x, y, z, turn }: BikePose, amount: number, seconds: number): void {
      group.visible = amount > 0.01;
      if (!group.visible) return;
      aside
        .set(0.75, 1.75 + Math.sin(seconds * 1.1) * 0.16, 0.7 + Math.sin(seconds * 0.7) * 0.2)
        .applyAxisAngle(group.up, turn)
        .addScaledVector(fromAfar, 1 - amount);
      group.position.set(x, y, z).add(aside);
      group.rotation.set(0, turn, 0.06);
      // She flaps, and then she lets herself go
      const strength = Math.sin(seconds * 1.9) > -0.3 ? 0.85 : 0.12;
      const flap = Math.sin(seconds * 15) * strength;
      for (const { wing, side } of wings) wing.rotation.x = side * flap;
    },
  };
}
