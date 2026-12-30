import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  Object3D,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { borjaPlace } from '../../domain/life/brothers.ts';
import { riderSize } from '../../domain/life/cycling.ts';
import { wingsUp } from '../../domain/life/magpie.ts';
import { body, type Pose } from '../../domain/life/pose.ts';
import { behind, inFront, seated, type Seat } from '../../domain/life/riding.ts';
import {
  beats,
  flightAt,
  herAt,
  inTheSquare,
  meets,
  motoAt,
  perch,
  readyAt,
  saysAt,
  type Trip,
  tripOn,
  twoAt,
  twoMagpiesShot,
  wayToTheSea,
} from '../../domain/life/two-magpies.ts';
import type { Film } from '../camera/film.ts';
import { roams } from '../camera/lookout.ts';
import { loadModel } from '../land/load-layer.ts';
import { createBreeze } from '../materials/breeze.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import type { Borja } from './borja.ts';
import { createCarLights } from './car-lights.ts';
import { createFigure, type Figure } from './figure.ts';
import { createMagpie } from './magpie.ts';
import { type Moving, shapeOf } from './moving.ts';
import { loadRoutes } from './routes.ts';
import { roundToy, type Toy } from './toys.ts';
import { road } from './traffic.ts';

const feathers = 46;
const inks = ['#171b24', '#171b24', '#f4f3ee', '#2a72ad', '#1f8a74'];
const names = [
  'move_head',
  'move_shirt',
  'move_body',
  'move_arm-left',
  'move_arm-right',
  'move_forearm-left',
  'move_forearm-right',
];
/** From the hips of who sits to the ground, on the machine. */
const seats: readonly Seat[] = [inFront, behind];

export interface TwoMagpies extends Moving {
  readonly toys: readonly Toy[];
  onTheRoad(): readonly (Point3 & { readonly passes: true })[];
}

interface Options {
  readonly isStill: boolean;
  readonly borja: () => Borja | null;
  readonly heightAt: (x: number, z: number) => number;
  /** The card learns how to draw them before they are seen, and nobody notices when they appear. */
  readonly prepare: (objects: readonly Object3D[]) => Promise<unknown>;
  readonly onSay: (saying: number) => void;
  readonly onSound: (what: 'takeOff', at: Point3) => void;
  readonly onFilm: (film: Film) => void;
}

interface Company {
  readonly trip: Trip;
  readonly him: Figure;
  readonly her: Figure;
  readonly both: readonly Group[];
}

const still: Pose = {
  left: [0.14, 0.04, 0.22, 0.05],
  right: [0.14, 0.04, 0.22, 0.05],
  crouch: 0,
  lean: 0,
  yaw: 0,
  pitch: 0,
};

/**
 * One magpie on the way to the lighthouse. Whoever greets her once hears what is said of a magpie on her
 * own. Whoever greets her again, sees who she is.
 */
export function createTwoMagpies(
  toys: Group,
  { isStill, borja, heightAt, prepare, onSay, onSound, onFilm }: Options,
): TwoMagpies {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [streetLight]);
  const breeze = createBreeze();
  const hair = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(hair, [breeze.extension, streetLight]);
  const whole = new Group();
  const one = createMagpie(toys);
  const pair = [createMagpie(toys), createMagpie(toys)];
  const moto = new Group();
  moto.visible = false;
  moto.name = 'moto';
  const lights = createCarLights({ nose: 0.62, tail: -0.89, aside: 0.02, up: 0.66 }, 1);
  const cloud = new InstancedMesh(
    shapeOf(toys, 'move_feather'),
    new MeshLambertMaterial({ side: DoubleSide, vertexColors: true }),
    feathers,
  );
  roams(cloud);
  cloud.visible = false;
  const tint = new Color();
  for (let index = 0; index < feathers; index++) {
    cloud.setColorAt(index, tint.set(inks[index % inks.length] ?? '#fff'));
  }
  whole.add(one.group, ...pair.map(({ group }) => group), moto, cloud);
  const wheels: Mesh[] = [];
  const place = new Object3D();

  let greetings = 0;
  let since = Infinity;
  let said = 1;
  let isCalled = false;
  let coming: Promise<Company> | null = null;
  let company: Company | null = null;

  /** In his own clothes, or in hers: the same joints. */
  function personOf(file: Group, head: MeshLambertMaterial): Figure {
    const parts = new Group();
    for (const name of names) {
      const part = new Mesh(shapeOf(file, name), name === 'move_head' ? head : skin);
      part.name = name;
      parts.add(part);
    }
    return createFigure(parts);
  }

  async function gather(): Promise<Company> {
    const [himself, partner, { bus, cars }] = await Promise.all([
      loadModel('borja'),
      loadModel('partner'),
      loadRoutes(),
    ]);
    const machine = new Mesh(shapeOf(partner, 'move_moto'), skin);
    const round = shapeOf(partner, 'move_moto-wheel');
    for (const x of [-0.66, 0.68]) {
      const wheel = new Mesh(round, skin);
      wheel.position.set(x, 0.31, 0);
      wheels.push(wheel);
    }
    moto.add(machine, ...wheels);
    const [him, her] = [personOf(himself, skin), personOf(partner, hair)];
    const both = [him, her].map(({ parts }) => {
      const group = new Group();
      group.add(parts);
      group.scale.setScalar(riderSize);
      group.visible = false;
      whole.add(group);
      return group;
    });
    await prepare([whole]);
    return { trip: tripOn(wayToTheSea(bus.points, cars[2]?.points ?? [])), him, her, both };
  }

  /** Who greets her once may greet her again: then everything is here, and she does not make them wait. */
  function getReady(): Promise<Company> {
    coming ??= gather();
    return coming;
  }

  async function begin(): Promise<void> {
    if (isCalled) return;
    isCalled = true;
    try {
      company = await getReady();
    } catch (error) {
      console.warn('She stays a magpie', error);
      coming = null;
      return;
    } finally {
      isCalled = false;
    }
    const { trip } = company;
    since = 0;
    said = 1;
    onFilm({
      shot: ({ isTall }) => twoMagpiesShot(trip, since, isTall),
      sky: { moment: 'sunset' },
      score: 'road',
    });
  }

  function sit(group: Group, seat: Seat): void {
    place.position.set(seat.hips.x, seat.hips.y - body.hip * riderSize, 0);
    group.position.copy(place.position).applyMatrix4(moto.matrixWorld);
    group.quaternion.copy(moto.quaternion).multiply(sideways);
  }
  const sideways = new Object3D().rotateY(Math.PI / 2).quaternion.clone();

  /** In the square: he waits, she is there, and they look at each other. */
  function meet({ him, her, both }: Company, seconds: number): void {
    const [his, hers] = both;
    if (!his || !hers) return;
    const there = herAt(seconds);
    const turned = Math.min(1, Math.max(0, (seconds - beats.isHer - 0.5) / 0.7));
    his.position.set(borjaPlace.x, borjaPlace.y, borjaPlace.z);
    his.rotation.set(0, borjaPlace.turn + turned * 1.25, 0);
    hers.position.set(meets.x, meets.y, meets.z);
    hers.rotation.set(0, -0.35 - turned * 0.85, 0);
    hers.scale.setScalar(riderSize * Math.max(0.001, there));
    hers.visible = there > 0;
    const waves = Math.sin(Math.min(1, Math.max(0, (seconds - beats.isHer - 0.6) / 1.9)) * Math.PI);
    breeze.blow(0.16, seconds * 0.4);
    // He offers his hand, and she says hello with the other one
    him.take({ ...still, left: [0.3 * waves + 0.14, 0.75 * waves, 0.35, 0.05], pitch: 0.06 }, 0, 0);
    her.take(
      {
        ...still,
        left: [2.3 * waves + 0.14, 0.1, 0.2, Math.sin(seconds * 8) * 0.3 * waves],
        right: [0.2 * waves + 0.14, 0.7 * waves, 0.4, 0.05],
        pitch: 0.1,
      },
      0,
      0,
    );
    // He has seen a magpie come straight to him
    const looksUp = 1 - Math.min(1, Math.max(0, (seconds - beats.isHer) / 0.4));
    him.head.rotation.set(-0.08 - looksUp * 0.26, turned * 0.35 + looksUp * 0.5, 0);
    her.head.rotation.set(-0.12, -turned * 0.25, 0.05 * waves);
  }

  function ride({ trip, him, her, both }: Company, seconds: number): void {
    const { x, y, z, turn, climb, lean, metres, speed, size } = motoAt(trip, seconds);
    moto.visible = true;
    lights.mesh.visible = true;
    // Out of the square, the road is over the ground, and the way of the cars says how high
    const shakes = Math.sin(metres * 2.3) * 0.005 + Math.sin(metres * 5.9) * 0.0025;
    moto.position.set(x, (size < 1 ? y + road : heightAt(x, z) + 0.02) + shakes * size, z);
    moto.rotation.set(-lean, turn, climb, 'YZX');
    moto.scale.setScalar(size);
    for (const wheel of wheels) wheel.rotation.z = -metres / (0.312 * size);
    moto.updateMatrixWorld(true);
    lights.follow(0, moto);
    for (const [index, group] of both.entries()) {
      group.visible = true;
      group.scale.setScalar(riderSize * size);
      sit(group, seats[index] ?? inFront);
    }
    breeze.blow(0.1 + speed * 0.13, seconds);
    const stopped = Math.min(1, Math.max(0, (seconds - trip.arrives - 0.6) / 1.2));
    him.take(seated(inFront), 0, 0);
    her.take(seated(behind), 0, 0);
    // They look where they go, and at the end, at the sun
    him.head.rotation.set(-0.06, stopped * 0.75 - lean * 0.5, 0);
    her.head.rotation.set(
      -0.02 - speed * 0.004,
      stopped * 0.7 + Math.sin(seconds * 0.9) * 0.2,
      0.1 * stopped,
    );
  }

  function scatter(seconds: number): void {
    const age = seconds - beats.isHer + 0.15;
    cloud.visible = age > 0 && age < 3.4;
    if (!cloud.visible) return;
    for (let index = 0; index < feathers; index++) {
      const angle = index * 2.399;
      const strength = 0.7 + ((index * 0.618) % 1) * 1.1;
      const out = strength * (1 - Math.exp(-age * 2.4));
      const falls = age * (0.32 + ((index * 0.37) % 1) * 0.2);
      // The ones that come towards who looks go low: nobody has a feather on their face
      const front = Math.max(0, Math.sin(angle)) * Math.min(1, out * 1.6);
      place.position.set(
        meets.x + Math.cos(angle) * out * 0.8 + Math.sin(age * 3 + index) * 0.06,
        meets.y +
          0.55 +
          ((index * 0.29) % 1) * 0.9 * (1 - front * 0.9) +
          out * 0.5 * (1 - front) -
          falls,
        meets.z + Math.sin(angle) * out * 0.8,
      );
      place.position.y = Math.max(meets.y + 0.02, place.position.y);
      place.rotation.set(age * 2.2 + index, index * 1.7 + age, Math.sin(age * 4 + index) * 0.8);
      place.scale.setScalar(Math.min(1, age * 8) * (1 - Math.max(0, age - 2.6) / 0.8));
      place.updateMatrix();
      cloud.setMatrixAt(index, place.matrix);
    }
    place.rotation.set(0, 0, 0);
    place.scale.setScalar(1);
    cloud.instanceMatrix.needsUpdate = true;
  }

  function showHim(isThere: boolean): void {
    const real = borja()?.group;
    if (real) real.visible = isThere;
  }

  function end(): void {
    since = Infinity;
    greetings = 0;
    moto.visible = false;
    lights.mesh.visible = false;
    cloud.visible = false;
    for (const group of company?.both ?? []) group.visible = false;
    for (const { group } of pair) group.visible = false;
    showHim(true);
  }

  lights.mesh.visible = false;
  const waits = { ...perch, climb: 0 };
  one.idle(waits, 0);
  for (const { group } of pair) group.visible = false;

  return {
    objects: [whole, lights.mesh],
    toys: [
      roundToy(
        () => ({ ...perch, y: perch.y + 0.15 }),
        0.75,
        () => {
          if (since !== Infinity) return;
          greetings += 1;
          if (!isStill && greetings > 1) {
            void begin();
            return;
          }
          onSay(0);
          // If it does not arrive she stays a magpie, and it is asked for again
          if (!isStill) void getReady().catch(() => (coming = null));
        },
      ),
    ],
    onTheRoad() {
      if (!company || since < beats.rides || since > company.trip.arrives) return [];
      const { x, y, z } = motoAt(company.trip, since);
      return [{ x, y, z, passes: true }];
    },
    paint() {
      // They take the light of the map
    },
    move(elapsed, seconds) {
      if (since === Infinity || !company) {
        // She looks round, and takes something from the ground
        one.idle(waits, isStill ? 0 : seconds);
        return;
      }
      const before = since;
      since += elapsed;
      const { trip, both } = company;
      if (since > trip.takes) {
        end();
        return;
      }
      const says = saysAt(trip);
      while (since > (says[said - 1] ?? Infinity)) {
        onSay(said);
        said += 1;
      }
      const flying = flightAt(since);
      one.group.visible = flying !== null || since < beats.flies;
      if (flying) one.put(flying, since - beats.flies + wingsUp, flying);
      else if (since < beats.flies) {
        const { ready, crouch, turn } = readyAt(since);
        one.idle({ ...waits, turn }, seconds, ready, crouch);
      }
      if (before < beats.flies && since >= beats.flies) onSound('takeOff', perch);
      for (const index of [0, 1] as const) {
        const at = twoAt(trip, since, index);
        const bird = pair[index];
        if (!bird) continue;
        bird.group.visible = at !== null;
        if (at) bird.put(at, seconds + index * 0.4);
      }
      scatter(since);
      const isOnTheWay = since > beats.rides - 0.1;
      showHim(since < inTheSquare);
      for (const group of both) group.visible = since >= inTheSquare;
      if (isOnTheWay) ride(company, since);
      else if (since >= inTheSquare) meet(company, since);
    },
  };
}
