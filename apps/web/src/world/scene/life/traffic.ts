import { Color, type Group, InstancedMesh, Mesh, MeshLambertMaterial, Object3D } from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { createBus } from '../../domain/life/bus.ts';
import { speedsOf } from '../../domain/life/keep-distance.ts';
import { createRoute, type Route } from '../../domain/life/route.ts';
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

function put(on: Object3D, way: Route, metres: number): void {
  const { x, y, z, turn, climb } = way.at(metres);
  on.position.set(x, y + road, z);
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
  { cars, bus, trucks, van }: Routes,
  onFoot: () => readonly Walker[],
): Traffic {
  const material = new MeshLambertMaterial({ vertexColors: true });
  extendMaterial(material, [streetLight]);
  const drivers = cars.flatMap(({ many, speed, points }, route) => {
    const way = createRoute(points, true);
    return Array.from({ length: many }, (_, index) => ({
      way,
      // Spread over the route, but not as soldiers
      metres: ((index + ((index * 7 + route * 3) % 5) * 0.12) / many) * way.length,
      speed: speed * (0.9 + ((index * 13 + route * 5) % 10) * 0.02),
      now: speed,
    }));
  });
  const fleet = new InstancedMesh(shapeOf(parts, 'move_car'), material, drivers.length);
  const shade = createShade(drivers.length, 1.15, 0.7);
  const lamps = createCarLights(bodies.car, drivers.length);
  fleet.name = 'cars';
  roams(fleet);
  fleet.receiveShadow = true;
  const paint = new Color();
  for (const index of drivers.keys()) {
    fleet.setColorAt(index, paint.set(colours[(index * 3) % colours.length] ?? '#fff'));
  }

  const place = new Object3D();
  const heavy = (name: string) => {
    const mesh = new Mesh(shapeOf(parts, name), material);
    mesh.name = name.replace('move_', '');
    mesh.receiveShadow = true;
    return mesh;
  };
  const coach = { mesh: heavy('move_bus'), way: createRoute(bus.points, true) };
  const line = createBus(coach.way.length, bus.stops);
  const parcel = {
    mesh: heavy('move_van'),
    way: createRoute(van.points, true),
    metres: 40,
    speed: 2.3,
  };
  const cargoWay = createRoute(trucks.points, true);
  const cargo = [0.1, 0.62].map((start) => ({
    mesh: heavy('move_truck'),
    way: cargoWay,
    metres: cargoWay.length * start,
    speed: 2,
  }));

  const heavyLights = {
    bus: createCarLights(bodies.bus, 1),
    van: createCarLights(bodies.van, 1),
    truck: createCarLights(bodies.truck, cargo.length),
  };

  const everybody = () => [...drivers, { way: coach.way, metres: line.metres }, parcel, ...cargo];

  return {
    isFree: (x, z, radius) =>
      everybody().every(({ way, metres }) => {
        const at = way.at(metres);
        return Math.hypot(at.x - x, at.z - z) > radius;
      }),
    objects: [
      fleet,
      shade,
      lamps.mesh,
      coach.mesh,
      parcel.mesh,
      ...cargo.map(({ mesh }) => mesh),
      ...Object.values(heavyLights).map(({ mesh }) => mesh),
    ],
    paint({ night, rain, mist }: Mood) {
      lightCars(night, rain, mist);
    },
    move(elapsed) {
      const [walking, passing] = [onFoot(), [] as Walker[]];
      for (const one of walking) if (one.passes) passing.push(one);
      const speeds = speedsOf(
        everybody().map(({ way, metres }) => way.at(metres)),
        walking.filter(({ passes }) => !passes),
      );
      for (const [index, driver] of drivers.entries()) {
        const pace = driver.speed * (speeds[index] ?? 1);
        // Nobody stops dead, and nobody leaves as a rocket
        driver.now += (pace - driver.now) * (1 - Math.exp(-elapsed * 5));
        driver.metres = (driver.metres + driver.now * elapsed) % driver.way.length;
        put(place, driver.way, driver.metres);
        for (const one of passing) letPass(place, one, room.car);
        place.updateMatrix();
        fleet.setMatrixAt(index, place.matrix);
        shade.setMatrixAt(index, place.matrix);
        lamps.follow(index, place);
      }
      for (const mesh of [fleet, shade]) mesh.instanceMatrix.needsUpdate = true;
      line.ride(elapsed);
      put(coach.mesh, coach.way, line.metres);
      for (const one of passing) letPass(coach.mesh, one, room.heavy);
      coach.mesh.updateMatrix();
      heavyLights.bus.follow(0, coach.mesh);
      for (const one of [parcel, ...cargo]) {
        one.metres = (one.metres + one.speed * elapsed) % one.way.length;
        put(one.mesh, one.way, one.metres);
        for (const passer of passing) letPass(one.mesh, passer, room.heavy);
        one.mesh.updateMatrix();
      }
      heavyLights.van.follow(0, parcel.mesh);
      for (const [index, { mesh }] of cargo.entries()) heavyLights.truck.follow(index, mesh);
    },
  };
}
