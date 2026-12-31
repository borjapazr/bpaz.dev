import { Color, type Group, InstancedMesh, Mesh, MeshLambertMaterial, Object3D } from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { createRoadTraffic, type Vehicle } from '../../domain/life/road-traffic.ts';
import { roams } from '../camera/lookout.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import type { Mood } from '../sky/moods.ts';
import { bodies, createCarLights, lightCars } from './car-lights.ts';
import { type Moving, shapeOf } from './moving.ts';
import type { Routes } from './routes.ts';
import { createShade } from './shade.ts';

const colours = [
  '#9aa3a8',
  '#2b3f5a',
  '#b8322a',
  '#e9e7e0',
  '#4a5a4a',
  '#1b2329',
  '#d9dcdc',
  '#5f6f7c',
];
/** Wheels touch the road, which is a bit over the ground. */
export const road = 0.05;

function put(on: Object3D, { way, metres, aside }: Vehicle): void {
  const { x, y, z, turn, climb } = way.at(metres);
  on.position.set(x + Math.sin(turn) * aside, y + road, z + Math.cos(turn) * aside);
  on.rotation.set(0, turn, climb);
}

export interface Traffic extends Moving {
  /** Whether there is nothing with wheels so near a point. */
  isFree(x: number, z: number, radius: number): boolean;
}

/** Somebody on the road who is not in a car. Whoever passes does not stop: the cars move over. */
export interface Walker extends Pick<Point3, 'x' | 'z'> {
  readonly passes?: boolean;
}

/** How much room each one leaves, in metres: what is wide has to go nearly out of the road. */
const room = { car: 0.34, heavy: 0.56 } as const;

/** To its right, while there is somebody next to it who goes faster. */
function letPass(car: Object3D, { x, z }: Walker, leaves: number): void {
  const { position, rotation } = car;
  const away = Math.hypot(position.x - x, position.z - z);
  const aside = leaves * (1 - Math.min(1, Math.max(0, (away - 2.4) / 4)));
  position.x += Math.sin(rotation.y) * aside;
  position.z += Math.cos(rotation.y) * aside;
}

/** Everything with wheels, on its own side of the road and round the roundabouts as the code says. */
export function createTraffic(
  parts: Group,
  routes: Routes,
  onFoot: () => readonly Walker[],
): Traffic {
  const material = new MeshLambertMaterial({ vertexColors: true });
  extendMaterial(material, [streetLight]);
  const traffic = createRoadTraffic(routes);
  const cars = traffic.vehicles.filter(({ kind }) => kind === 'car');
  const fleet = new InstancedMesh(shapeOf(parts, 'move_car'), material, cars.length);
  const shade = createShade(cars.length, 1.15, 0.7);
  const lamps = createCarLights(bodies.car, cars.length);
  fleet.name = 'cars';
  roams(fleet);
  fleet.receiveShadow = true;
  const paint = new Color();
  for (const index of cars.keys()) {
    fleet.setColorAt(index, paint.set(colours[(index * 3) % colours.length] ?? '#fff'));
  }

  /** Who is on the road without a car: the ones that are there, and the ones that go by. */
  const standing: Walker[] = [];
  const passing: Walker[] = [];
  const place = new Object3D();
  /** The bus, the van and the trucks: each one is a drawing of its own, with its lamps. */
  const heavy = (['bus', 'van', 'truck'] as const).map((kind) => {
    const all = traffic.vehicles.filter((one) => one.kind === kind);
    const lights = createCarLights(bodies[kind], all.length);
    const meshes = all.map(() => {
      const mesh = new Mesh(shapeOf(parts, `move_${kind}`), material);
      mesh.name = kind;
      mesh.receiveShadow = true;
      return mesh;
    });
    return { all, lights, meshes };
  });

  return {
    isFree: (x, z, radius) => traffic.isFree(x, z, radius),
    objects: [
      fleet,
      shade,
      lamps.mesh,
      ...heavy.flatMap(({ meshes }) => meshes),
      ...heavy.map(({ lights }) => lights.mesh),
    ],
    paint({ night, rain, mist }: Mood) {
      lightCars(night, rain, mist);
    },
    move(elapsed) {
      standing.length = 0;
      passing.length = 0;
      for (const one of onFoot()) (one.passes ? passing : standing).push(one);
      traffic.ride(elapsed, standing);
      for (const [index, car] of cars.entries()) {
        put(place, car);
        for (const one of passing) letPass(place, one, room.car);
        place.updateMatrix();
        fleet.setMatrixAt(index, place.matrix);
        shade.setMatrixAt(index, place.matrix);
        lamps.follow(index, place);
      }
      for (const mesh of [fleet, shade]) mesh.instanceMatrix.needsUpdate = true;
      for (const { all, lights, meshes } of heavy) {
        for (const [index, one] of all.entries()) {
          const mesh = meshes[index];
          if (!mesh) continue;
          put(mesh, one);
          for (const passer of passing) letPass(mesh, passer, room.heavy);
          mesh.updateMatrix();
          lights.follow(index, mesh);
        }
      }
    },
  };
}
