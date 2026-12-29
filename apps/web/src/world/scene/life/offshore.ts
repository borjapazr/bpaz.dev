import { offshore } from '@bpaz/map-data';
import {
  Color,
  DoubleSide,
  type Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
} from 'three';

import { type ShipName, shipAt } from '../../domain/life/offshore.ts';
import type { Mood } from '../moods.ts';
import { type Moving, shapeOf } from './moving.ts';
import { createWake } from './water.ts';

/** How much the sea moves each one: a raft is as wide as a house, and held by its anchors. */
const swell = {
  trawler: { up: 0.05, roll: 0.045, lamp: [0.5, 2.4] },
  launch: { up: 0.05, roll: 0.06, lamp: [-0.2, 0.9] },
  raft: { up: 0.02, roll: 0.006, lamp: [0.35, 1.2] },
} as const;
const kinds = ['trawler', 'launch', 'raft'] as const;

/**
 * Who works at the left of the country, and two ships that go by along the horizon. Decoration: nobody can press them.
 * Four drawings in all, however many boats there are, and three for each ship.
 */
export function createOffshore(parts: Group, boats: Group): Moving {
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const lit = new MeshBasicMaterial();
  const windows = new MeshBasicMaterial();
  // Brighter than anything painted: from so far away a window is less than a dot
  const warm = new Color('#ffdf9e').multiplyScalar(2.2);
  const foam = { value: new Color('#e9f6f4') };
  const clock = { value: 0 };
  const lamps = new InstancedMesh(new SphereGeometry(0.1, 8, 6), lit, offshore.length);

  const fleet = kinds.map((kind) => {
    const spots = offshore.filter((one) => one.kind === kind);
    const shape = shapeOf(kind === 'raft' ? parts : boats, `move_${kind}`);
    const mesh = new InstancedMesh(shape, material, spots.length);
    // They are spread over half of the sea: what can be seen of them is not worth asking
    mesh.frustumCulled = false;
    return { kind, spots, mesh };
  });
  lamps.frustumCulled = false;

  const horizon = (['cruise', 'freighter'] as const satisfies readonly ShipName[]).map((name) => {
    const ship = new Object3D();
    ship.name = name;
    ship.add(new Mesh(shapeOf(parts, `move_${name}`), material));
    ship.add(new Mesh(shapeOf(parts, `move_${name}-windows`), windows));
    const wake = createWake(46, foam, clock);
    wake.position.x -= 14;
    ship.add(wake);
    return { name, ship };
  });

  const one = new Object3D();
  function sway(seconds: number): void {
    let lamp = 0;
    for (const { kind, spots, mesh } of fleet) {
      const { up, roll, lamp: at } = swell[kind];
      for (const [index, { x, z, turn }] of spots.entries()) {
        const own = index * 2.1 + x;
        one.position.set(x, Math.sin(seconds * 1.1 + own) * up, z);
        one.rotation.set(
          Math.sin(seconds * 0.9 + own) * roll,
          turn + Math.sin(seconds * 0.11 + own) * roll,
          Math.sin(seconds * 0.7 + own) * roll * 0.6,
        );
        one.updateMatrix();
        mesh.setMatrixAt(index, one.matrix);
        one.translateX(at[0]).translateY(at[1]);
        one.updateMatrix();
        lamps.setMatrixAt(lamp++, one.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    lamps.instanceMatrix.needsUpdate = true;
  }
  sway(0);

  return {
    objects: [...fleet.map(({ mesh }) => mesh), lamps, ...horizon.map(({ ship }) => ship)],
    paint({ night, seaFoam }: Mood) {
      lit.color.set('#ffd9a0').multiplyScalar(0.2 + night * 0.8);
      windows.color.set('#16263f').lerp(warm, night);
      foam.value.copy(seaFoam);
    },
    move(_elapsed, seconds) {
      clock.value = seconds;
      sway(seconds);
      for (const { name, ship } of horizon) {
        const { x, z, turn } = shipAt(name, seconds);
        ship.position.set(x, 0, z);
        ship.rotation.y = turn;
      }
    },
  };
}
