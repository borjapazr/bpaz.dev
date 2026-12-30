import { Color, DoubleSide, type Group, Mesh, MeshLambertMaterial, Object3D } from 'three';

import { silAt, wheel } from '../../domain/life/neighbours.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import { type Moving, shapeOf } from './moving.ts';
import { createWake } from './water.ts';

/** Who is always busy: some of them do not even move, and the map was empty without them. */
export function createNeighbours(file: Group, isStill: boolean): Moving {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [streetLight]);
  const [busy, mill, boat] = [
    new Mesh(shapeOf(file, 'move_busy'), skin),
    new Mesh(shapeOf(file, 'move_wheel'), skin),
    new Object3D(),
  ];
  mill.position.set(wheel.x, wheel.y, wheel.z);
  for (const one of [busy, mill]) one.castShadow = true;
  const [foam, clock] = [{ value: new Color('#e9f6f4') }, { value: 0 }];
  const wake = createWake(3.4, foam, clock);
  wake.scale.setScalar(0.5);
  boat.add(new Mesh(shapeOf(file, 'move_sil'), skin), wake);
  boat.name = 'sil';

  function show(seconds: number): void {
    mill.rotation.z = seconds * wheel.turnsPerSecond * Math.PI * 2;
    const { x, y, z, turn } = silAt(seconds);
    boat.position.set(x, y + 0.05 + Math.sin(seconds * 1.3) * 0.012, z);
    boat.rotation.y = turn;
  }
  show(0);
  wake.visible = !isStill;
  return {
    objects: [busy, mill, boat],
    paint({ seaFoam }) {
      foam.value.copy(seaFoam);
    },
    move(_, seconds) {
      if (isStill) return;
      clock.value = seconds;
      show(seconds);
    },
  };
}
