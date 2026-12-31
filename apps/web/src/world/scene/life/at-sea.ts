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

import type { Point3 } from '../../domain/camera.ts';
import { fleet, type Haste, sailed } from '../../domain/life/fleet.ts';
import {
  anyMoment,
  type Cruising,
  hornPlace,
  saysHelloBetween,
  shipAt,
  type ShipName,
} from '../../domain/life/offshore.ts';
import type { OnTheWater } from '../../domain/life/sea-creatures.ts';
import { createVoyage, roundOf, travellersOf, type Voyage } from '../../domain/life/voyage.ts';
import type { Lookout } from '../camera/lookout.ts';
import type { Mood } from '../sky/moods.ts';
import { type Moving, shapeOf } from './moving.ts';
import { createWakes } from './wakes.ts';

/** A raft is as wide as a house, and held by its anchors: the sea hardly moves it. */
const raft = { up: 0.02, roll: 0.006, lamp: [0.35, 1.2] } as const;
const swellOf = (kind: Offshore['kind']) => {
  if (kind === 'raft') return raft;
  const { sways, lamp } = fleet[kind];
  return { up: 0.05, roll: 0.045 * sways, lamp };
};
const kinds = ['raft', ...boatKinds] as const;
const shipNames = ['cruise', 'freighter'] as const satisfies readonly ShipName[];
/** What a ship leaves behind it is as long as a street. */
const wakeOfAShip = 46;

/** One of them: where it stays, or where it goes. */
interface Afloat {
  readonly kind: Offshore['kind'];
  readonly spot: Offshore | null;
  readonly voyage: Voyage | null;
  /** Seconds that it goes ahead of the first one of its circuit. */
  readonly ahead: number;
  /** What it does on its own, for no two of them to go up and down together. */
  readonly own: number;
}

export interface AtSea extends Moving {
  /** Where the ones that go from one side to another will be, so many seconds from now. */
  whereIn(seconds: number): readonly OnTheWater[];
  /** Somebody comes who does not wait: they hurry for a while, or let it go by. */
  makeRoom(haste: Haste): void;
}

interface Options {
  /** The rafts and the ships of the horizon, and the boats. */
  readonly parts: Group;
  readonly boats: Group;
  readonly sees: Lookout['sees'];
  /** A ship says hello. */
  readonly onHorn: (at: Point3) => void;
}

/**
 * Who is on the sea: the boats that come into the rías and go out, who works at the left of the country, and two ships
 * that go by along the horizon. Decoration: nobody can press them. One drawing for each kind of boat, however many there
 * are, one for what all of them leave on the water, and two for each ship.
 */
export function createAtSea({ parts, boats, sees, onHorn }: Options): AtSea {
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

  const travellers = travellersOf().map(({ kind, voyage, ahead }, index): Afloat => {
    return { kind, voyage, ahead, spot: null, own: index * 2.9 };
  });
  const all: readonly Afloat[] = [
    ...travellers,
    ...offshore.map((spot, index): Afloat => {
      const way = roundOf(spot);
      const voyage = way && spot.sails ? createVoyage(way, spot.sails.speed) : null;
      return { kind: spot.kind, spot, voyage, ahead: 0, own: index * 2.1 + spot.x };
    }),
  ];
  const lamps = new InstancedMesh(new SphereGeometry(0.1, 8, 6), lit, all.length);
  const wakes = createWakes(all.filter(({ voyage }) => voyage).length + shipNames.length, foam);
  const afloat = kinds.map((kind) => {
    const who = all.filter((one) => one.kind === kind);
    const shape = shapeOf(kind === 'raft' ? parts : boats, `move_${kind}`);
    const mesh = new InstancedMesh(shape, material, who.length);
    mesh.name = kind;
    shape.computeBoundingSphere();
    // They are spread over half of the sea. Each one is looked at on its own
    mesh.frustumCulled = false;
    return { who, mesh, swell: swellOf(kind), big: (shape.boundingSphere?.radius ?? 0) + 1 };
  });
  lamps.name = 'lamps-at-sea';
  lamps.frustumCulled = false;

  const horizon = shipNames.map((name) => {
    const ship = new Object3D();
    ship.name = name;
    ship.add(new Mesh(shapeOf(parts, `move_${name}`), material));
    ship.add(new Mesh(shapeOf(parts, `move_${name}-windows`), windows));
    ship.visible = false;
    let last: Cruising | null = null;
    return {
      ship,
      begins: anyMoment(Math.random()),
      sail(seconds: number): Cruising | null {
        const now = shipAt(name, seconds);
        ship.visible = now !== null;
        if (now) {
          ship.position.set(now.x, now.y, now.z);
          ship.rotation.y = now.turn;
        }
        if (name === 'cruise' && saysHelloBetween(last, now)) onHorn(hornPlace);
        last = now;
        return now;
      },
    };
  });

  const one = new Object3D();
  let now = 0;
  /** Seconds that the fleet is ahead of the clock, or behind it, for having made room before. */
  let early = 0;
  let haste: Haste | null = null;
  let asked = 0;
  /** The second of their round: all of them hurry, or wait, together. */
  const fleetAt = (seconds: number) =>
    early + (haste ? asked + sailed(haste, seconds - asked) : seconds);
  /** How much more than on a good day the sea moves them. */
  let rough = 1;

  function sail(seconds: number): void {
    now = seconds;
    let lamp = 0;
    wakes.begin(seconds);
    for (const { who, mesh, swell, big } of afloat) {
      const { up, roll, lamp: at } = swell;
      let here = 0;
      for (const { kind, spot, voyage, ahead, own } of who) {
        const going = voyage?.at(fleetAt(seconds) + ahead);
        const { x, z, turn } = going ?? spot ?? { x: 0, z: 0, turn: 0 };
        // Who goes from one side to another is always the first one of its kind: a film may follow it
        if (spot && !sees(x, 1, z, big)) continue;
        one.position.set(x, Math.sin(seconds * 1.1 + own) * up * rough, z);
        one.rotation.set(
          Math.sin(seconds * 0.9 + own) * roll * rough + (going?.heel ?? 0),
          // Who stays swings on its anchor
          turn + (going ? 0 : Math.sin(seconds * 0.11 + own) * roll),
          Math.sin(seconds * 0.7 + own) * roll * 0.6 * rough,
        );
        one.updateMatrix();
        mesh.setMatrixAt(here++, one.matrix);
        one.translateX(at[0]).translateY(at[1]);
        one.updateMatrix();
        lamps.setMatrixAt(lamp++, one.matrix);
        if (voyage && going && kind !== 'raft' && sees(x, 0, z, fleet[kind].wake)) {
          wakes.lay(voyage.way, going, fleet[kind]);
        }
      }
      mesh.count = here;
      mesh.visible = here > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
    for (const far of horizon) {
      const ship = far.sail(seconds + far.begins);
      if (ship && ship.y > -2) wakes.layStraight(ship, wakeOfAShip);
    }
    wakes.end();
    lamps.count = lamp;
    lamps.visible = lamp > 0;
    lamps.instanceMatrix.needsUpdate = true;
  }
  sail(0);

  return {
    objects: [
      ...afloat.map(({ mesh }) => mesh),
      lamps,
      wakes.mesh,
      ...horizon.map(({ ship }) => ship),
    ],
    whereIn: (seconds) =>
      travellers.flatMap(({ voyage, ahead }) => voyage?.at(fleetAt(now + seconds) + ahead) ?? []),
    makeRoom(next) {
      early = fleetAt(now) - now;
      haste = next;
      asked = now;
    },
    paint({ night, seaFoam, storm }: Mood) {
      rough = 1 + storm * 2.2;
      lit.color.set('#ffd9a0').multiplyScalar(0.2 + night * 0.8);
      windows.color.set('#16263f').lerp(warm, night);
      foam.value.copy(seaFoam);
    },
    move(_elapsed, seconds) {
      sail(seconds);
    },
  };
}
