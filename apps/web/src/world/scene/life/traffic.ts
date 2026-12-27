import {
  Color,
  type Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';

import { createBus } from '../../domain/life/bus.ts';
import { speedsOf } from '../../domain/life/keep-distance.ts';
import { createRoute, type Route } from '../../domain/life/route.ts';
import { extendMaterial } from '../extend-material.ts';
import type { Mood } from '../moods.ts';
import { streetLight } from '../street-light.ts';
import { type Moving, shapeOf } from './moving.ts';
import type { Routes } from './routes.ts';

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
const road = 0.05;

/** A dark spot under each car. The shadows of the map are not drawn again for them. */
function createShade(count: number): InstancedMesh {
  const shade = new InstancedMesh(
    new PlaneGeometry(1.15, 0.7).rotateX(-Math.PI / 2).translate(0, 0.012, 0),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
      vertexShader: `varying vec2 at; void main() {
        at = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
      fragmentShader: `varying vec2 at; void main() {
        gl_FragColor = vec4(0.02, 0.03, 0.06, 0.5 * smoothstep(1.0, 0.35, length(at * vec2(1.0, 1.05))));
      }`,
    }),
    count,
  );
  shade.frustumCulled = false;
  return shade;
}

function put(on: Object3D, way: Route, metres: number): void {
  const { x, y, z, turn, climb } = way.at(metres);
  on.position.set(x, y + road, z);
  on.rotation.set(0, turn, climb);
}

/** Everything with wheels, on its own side of the road and round the roundabouts as the code says. */
export function createTraffic(parts: Group, { cars, bus, trucks, van }: Routes): Moving {
  const material = new MeshLambertMaterial({ vertexColors: true });
  extendMaterial(material, [streetLight]);
  const lights = new MeshBasicMaterial({ color: '#000' });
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
  const shade = createShade(drivers.length);
  const lamps = new InstancedMesh(
    new PlaneGeometry(0.05, 0.34).rotateY(Math.PI / 2),
    lights,
    drivers.length,
  );
  fleet.frustumCulled = false;
  lamps.frustumCulled = false;
  fleet.receiveShadow = true;
  const paint = new Color();
  for (const index of drivers.keys()) {
    fleet.setColorAt(index, paint.set(colours[(index * 3) % colours.length] ?? '#fff'));
  }

  const place = new Object3D();
  const heavy = (name: string) => {
    const mesh = new Mesh(shapeOf(parts, name), material);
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

  return {
    objects: [fleet, shade, lamps, coach.mesh, parcel.mesh, ...cargo.map(({ mesh }) => mesh)],
    paint({ night }: Mood) {
      lights.color.set('#fff0c8').multiplyScalar(night);
      lamps.visible = night > 0.05;
    },
    move(elapsed) {
      const speeds = speedsOf(
        [...drivers, { way: coach.way, metres: line.metres }, parcel, ...cargo].map(
          ({ way, metres }) => way.at(metres),
        ),
      );
      for (const [index, driver] of drivers.entries()) {
        const pace = driver.speed * (speeds[index] ?? 1);
        // Nobody stops dead, and nobody leaves as a rocket
        driver.now += (pace - driver.now) * (1 - Math.exp(-elapsed * 5));
        driver.metres = (driver.metres + driver.now * elapsed) % driver.way.length;
        put(place, driver.way, driver.metres);
        place.updateMatrix();
        fleet.setMatrixAt(index, place.matrix);
        shade.setMatrixAt(index, place.matrix);
        // Both lamps are one line of light in front
        place.translateX(0.46);
        place.translateY(0.17);
        place.updateMatrix();
        lamps.setMatrixAt(index, place.matrix);
      }
      for (const mesh of [fleet, shade, lamps]) mesh.instanceMatrix.needsUpdate = true;
      line.ride(elapsed);
      put(coach.mesh, coach.way, line.metres);
      for (const one of [parcel, ...cargo]) {
        one.metres = (one.metres + one.speed * elapsed) % one.way.length;
        put(one.mesh, one.way, one.metres);
      }
    },
  };
}
