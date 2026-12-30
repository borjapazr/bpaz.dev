import { boatKinds, type Offshore, offshore } from '@bpaz/map-data';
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

import { fleet } from '../../domain/life/fleet.ts';
import { type ShipName, shipAt } from '../../domain/life/offshore.ts';
import type { Lookout } from '../camera/lookout.ts';
import type { Mood } from '../sky/moods.ts';
import { type Moving, shapeOf } from './moving.ts';
import { createWake } from './water.ts';

/** A raft is as wide as a house, and held by its anchors: the sea hardly moves it. */
const raft = { up: 0.02, roll: 0.006, lamp: [0.35, 1.2] } as const;
const swellOf = (kind: Offshore['kind']) => {
  if (kind === 'raft') return raft;
  const { sways, lamp } = fleet[kind];
  return { up: 0.05, roll: 0.045 * sways, lamp };
};
const kinds = ['raft', ...boatKinds] as const;

/**
 * Who works at the left of the country, and two ships that go by along the horizon. Decoration: nobody can press them.
 * One drawing for each kind of boat, however many there are, and three for each ship.
 */
export function createOffshore(parts: Group, boats: Group, sees: Lookout['sees']): Moving {
  const material = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
    // Their faces are flat, and where each one looks does not travel: `faceted` in `optimise.ts`
    flatShading: true,
  });
  const lit = new MeshBasicMaterial();
  const windows = new MeshBasicMaterial();
  // Brighter than anything painted: from so far away a window is less than a dot
  const warm = new Color('#ffdf9e').multiplyScalar(2.2);
  const foam = { value: new Color('#e9f6f4') };
  const clock = { value: 0 };
  const lamps = new InstancedMesh(new SphereGeometry(0.1, 8, 6), lit, offshore.length);

  const afloat = kinds.map((kind) => {
    const spots = offshore.filter((one) => one.kind === kind);
    const shape = shapeOf(kind === 'raft' ? parts : boats, `move_${kind}`);
    const mesh = new InstancedMesh(shape, material, spots.length);
    mesh.name = `offshore-${kind}`;
    shape.computeBoundingSphere();
    // They are spread over half of the sea. Each one is looked at on its own
    mesh.frustumCulled = false;
    return { spots, mesh, swell: swellOf(kind), big: (shape.boundingSphere?.radius ?? 0) + 1 };
  });
  lamps.name = 'offshore-lamps';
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
  /** How much more than on a good day the sea moves them. */
  let rough = 1;
  function sway(seconds: number): void {
    let lamp = 0;
    for (const { spots, mesh, swell, big } of afloat) {
      const { up, roll, lamp: at } = swell;
      let here = 0;
      for (const [index, { x, z, turn }] of spots.entries()) {
        if (!sees(x, 1, z, big)) continue;
        const own = index * 2.1 + x;
        one.position.set(x, Math.sin(seconds * 1.1 + own) * up * rough, z);
        one.rotation.set(
          Math.sin(seconds * 0.9 + own) * roll * rough,
          turn + Math.sin(seconds * 0.11 + own) * roll,
          Math.sin(seconds * 0.7 + own) * roll * 0.6 * rough,
        );
        one.updateMatrix();
        mesh.setMatrixAt(here++, one.matrix);
        one.translateX(at[0]).translateY(at[1]);
        one.updateMatrix();
        lamps.setMatrixAt(lamp++, one.matrix);
      }
      mesh.count = here;
      mesh.visible = here > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
    lamps.count = lamp;
    lamps.visible = lamp > 0;
    lamps.instanceMatrix.needsUpdate = true;
  }
  sway(0);

  return {
    objects: [...afloat.map(({ mesh }) => mesh), lamps, ...horizon.map(({ ship }) => ship)],
    paint({ night, seaFoam, storm }: Mood) {
      rough = 1 + storm * 2.2;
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
