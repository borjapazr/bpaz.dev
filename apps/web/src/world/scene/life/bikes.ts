import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { bike, bikeSize, crankAt, riderSize, saddle } from '../../domain/life/cycling.ts';
import { body } from '../../domain/life/pose.ts';
import { rideShot } from '../../domain/life/ride-shots.ts';
import {
  type BikePose,
  bikeAt,
  bikesPlace,
  cowsOnTheRoad,
  escortAt,
  farewell,
  goodbye,
  type GuestPose,
  guestAt,
  heartbeat,
  lines,
  looksBack,
  onTheRoad,
  parkedBikes,
  pickUpAt,
  pickUpSounds,
  riderAt,
  rideTakesAll,
} from '../../domain/life/ride.ts';
import type { Film } from '../camera/film.ts';
import { roams } from '../camera/lookout.ts';
import { type Extension, extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import { createMagpie } from './magpie.ts';
import { type Moving, shapeOf } from './moving.ts';
import { loadRiders, type Rider } from './riders.ts';
import { createSaucer, glowMaterial } from './saucer.ts';
import { roundToy, type Toy } from './toys.ts';

const frames = ['#c4392c', '#d8b23a', '#2f6fa8', '#3f7f5a'];
/** Lying on the grass, a bit more than flat: the handlebar holds it. */
const flat = 1.36;

/** What is white in the model has the colour of each one, and the rest has its own. */
export const ownColour: Extension = {
  name: 'own-colour',
  vertexBody: `#if defined(USE_INSTANCING_COLOR) && defined(USE_COLOR)
      float isWhite = step(0.96, min(color.r, min(color.g, color.b)));
      vColor.rgb = color.rgb * mix(vec3(1.0), instanceColor.rgb, isWhite);
    #endif`,
};

export interface Bikes extends Moving {
  readonly toys: readonly Toy[];
  /** Where a car has to wait for them. */
  onTheRoad(): readonly Point3[];
  /** How far on the road the cows are, from 0 to 1. */
  cowsCross(): number;
}

interface Options {
  readonly isStill: boolean;
  readonly eye: () => Vector3;
  readonly heightAt: (x: number, z: number) => number;
  /** One of the things that are said, in their order. */
  readonly onTouch: (saying: number) => void;
  readonly onSound: (what: 'takeOff' | 'saucer' | 'beam', at: Point3) => void;
  /** It is about to begin. */
  readonly onBegin: () => void;
  /** It wants to be seen from where it was thought. */
  readonly onFilm: (film: Film) => void;
}

function createSkin(): MeshLambertMaterial {
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(material, [ownColour, streetLight]);
  return material;
}

/** The two that only the first bike carries: who goes in the basket, and what covers them. */
function createPassenger(file: Group) {
  const skin = createSkin();
  const wicker = new Mesh(shapeOf(file, 'move_basket'), skin);
  wicker.castShadow = true;
  const sheet = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
    emissive: '#ffb25e',
    emissiveIntensity: 0,
  });
  extendMaterial(sheet, [streetLight]);
  const [closed, open] = (['closed', 'open'] as const).map(
    (name) => new Mesh(shapeOf(file, `move_cloth-${name}`), sheet),
  );
  const guest = new Group();
  const arms = (
    [
      ['left', -1],
      ['right', 1],
    ] as const
  ).map(([name, side]) => {
    // Each arm turns round its shoulder
    const joint = new Group();
    joint.position.set(0.01, 0.155, side * 0.066);
    const arm = new Mesh(
      shapeOf(file, `move_guest-arm-${name}`).translate(-0.01, -0.155, -side * 0.066),
      skin,
    );
    joint.add(arm);
    guest.add(joint);
    return joint;
  });
  guest.add(new Mesh(shapeOf(file, 'move_guest'), skin));
  const inBasket = new Group();
  inBasket.position.set(bike.basket.x, bike.basket.y, 0);
  inBasket.add(wicker);
  for (const one of [closed, open]) if (one) inBasket.add(one);
  const glow = new InstancedMesh(new PlaneGeometry(1, 1), glowMaterial(new Color('#ff9a3c')), 1);
  roams(glow);
  const heart = new Vector3();
  const size = new Matrix4();
  const upright = new Quaternion();
  const upwards = new Vector3(0, 1, 0);

  return {
    inBasket,
    guest,
    glow,
    /** With the bike already in its place, and the saucer over it. */
    show(
      { is, rises, beats }: GuestPose,
      {
        above,
        night,
        seconds,
        eye,
      }: {
        readonly above: Point3 | null;
        readonly night: number;
        readonly seconds: number;
        readonly eye: Vector3;
      },
    ): void {
      if (closed) closed.visible = is === 'covered';
      if (open) {
        open.visible = is !== 'covered';
        // When they go it is left in a heap
        const left = is === 'rising' ? Math.max(0.3, 1 - rises * 12) : is === 'gone' ? 0.3 : 1;
        open.scale.set(1, left, 1);
        open.position.y = 0.2 * (1 - left);
      }
      sheet.emissiveIntensity = is === 'covered' || is === 'looking' ? beats * night * 0.3 : 0;
      guest.visible = is === 'looking' || is === 'rising';
      inBasket.matrixWorld.decompose(guest.position, guest.quaternion, guest.scale);
      if (is === 'rising' && above) {
        guest.position.lerp(heart.set(above.x, above.y - 0.4, above.z), rises);
        // Upright, and looking back at who is left on the ground
        upright.setFromAxisAngle(upwards, looksBack - Math.PI / 2);
        guest.quaternion.slerp(upright, Math.min(1, rises * 14));
        guest.scale.multiplyScalar(1 + Math.sin(Math.min(1, rises * 1.6) * Math.PI) * 0.35);
      }
      const waves = is === 'rising' ? Math.min(1, rises * 9) : 0;
      const [left, right] = arms;
      left?.rotation.set(0, 0.25 * (1 - waves), 0.5 - waves * 1.2);
      right?.rotation.set(
        Math.sin(seconds * 7) * 0.3 * waves,
        -0.25 * (1 - waves),
        0.5 + waves * 0.75,
      );
      // The light that they have inside is warm, also in the green one
      const warm = is === 'rising' ? 1.3 : 0.5 * night;
      skin.color.setRGB(1 + warm * 1.15, 1 + warm * 0.8, 1 + warm * 0.45);
      const power = beats * (0.25 + night * 0.75);
      glow.visible = power > 0.02;
      heart.set(0.03, is === 'covered' ? 0.3 : 0.14, 0).applyQuaternion(guest.quaternion);
      heart.multiplyScalar(guest.scale.x).add(guest.position);
      const far = Math.min(1.1, Math.max(0.55, heart.distanceTo(eye) * 0.012));
      glow.setMatrixAt(0, size.makeScale(far * power, far * power, 1).setPosition(heart));
      glow.instanceMatrix.needsUpdate = true;
    },
  };
}

/**
 * Four bikes on the grass, and something that breathes in a basket. If somebody touches them, four
 * friends come out of the hut and take it home: down the road, over the cows, round the lighthouse and
 * across the moon, to where somebody waits. The camera goes with them.
 */
export function createBikes(
  file: Group,
  { isStill, eye, heightAt, onTouch, onSound, onBegin, onFilm }: Options,
): Bikes {
  const count: number = parkedBikes.length;
  const many = (name: string, size = count) => {
    const mesh = new InstancedMesh(shapeOf(file, name), createSkin(), size);
    mesh.castShadow = true;
    return roams(mesh);
  };
  const machine = many('move_bike');
  const frame = many('move_bike-frame');
  const wheels = many('move_bike-wheel', count * 2);
  const cranks = many('move_bike-crank');
  const paint = new Color();
  for (const index of parkedBikes.keys()) {
    frame.setColorAt(index, paint.set(frames[index % frames.length] ?? '#fff'));
  }
  machine.name = 'bikes';
  const machines = [machine, frame, wheels, cranks];
  /** Of who rides: it says how much light falls on them. */
  const alive = createSkin();
  const passenger = createPassenger(file);
  passenger.guest.name = 'guest';
  const visitor = createSaucer();
  const { saucer, pool } = visitor;
  const magpie = createMagpie(file);
  for (const one of [saucer, pool, magpie.group]) one.visible = false;

  /** Each bike, with what turns on it and the place of who rides it. */
  const places = parkedBikes.map((_, index) => {
    const place = new Object3D();
    place.rotation.order = 'YZX';
    place.scale.setScalar(bikeSize);
    const [back, front, crank, seat] = [
      new Object3D(),
      new Object3D(),
      new Object3D(),
      new Object3D(),
    ];
    back.position.set(bike.wheels.back, bike.wheels.axle, 0);
    front.position.set(bike.wheels.front, bike.wheels.axle, 0);
    crank.position.set(bike.crank.x, bike.crank.y, 0);
    seat.position.set(saddle.x, saddle.y - (body.hip * riderSize) / bikeSize, 0);
    seat.rotation.y = Math.PI / 2;
    place.add(back, front, crank, seat);
    if (index === 0) place.add(passenger.inBasket);
    return { place, back, front, crank, seat };
  });
  const [first] = places;

  let since = Infinity;
  /** Whether who was in the basket has gone home. They come back with the next ride. */
  let isEmpty = false;
  let isWaiting = false;
  let said = 0;
  let night = 0;
  let riders: readonly Rider[] | null = null;
  const company = new Group();

  function put(index: number, pose: BikePose): void {
    const home = parkedBikes[index];
    const parts = places[index];
    if (!home || !parts) return;
    const { place, back, front, crank } = parts;
    const { x, y, z, stands, turn, climb, lean, metres } = pose;
    place.position.set(x, y + (1 - stands) * 0.06, z);
    place.rotation.set(home.falls * flat * (1 - stands) - lean, turn, climb);
    back.rotation.z = -metres / (bike.wheels.axle * bikeSize);
    front.rotation.z = back.rotation.z;
    crank.rotation.z = crankAt(metres, index);
    place.updateMatrixWorld(true);
    machine.setMatrixAt(index, place.matrixWorld);
    frame.setMatrixAt(index, place.matrixWorld);
    cranks.setMatrixAt(index, crank.matrixWorld);
    wheels.setMatrixAt(index * 2, back.matrixWorld);
    wheels.setMatrixAt(index * 2 + 1, front.matrixWorld);
  }

  function show(seconds: number): void {
    const now = Math.min(since, rideTakesAll);
    const poses = parkedBikes.map((_, index) => bikeAt(now === rideTakesAll ? 0 : now, index));
    for (const [index, pose] of poses.entries()) {
      put(index, pose);
      const seat = places[index]?.seat;
      if (seat) {
        riders?.[index]?.show(riderAt(now, index), {
          seat,
          crank: crankAt(pose.metres, index),
          seconds: now,
          heightAt,
        });
      }
    }
    for (const mesh of machines) mesh.instanceMatrix.needsUpdate = true;
    const above = pickUpAt(now);
    saucer.visible = above !== null;
    pool.visible = false;
    if (above) visitor.show(above, above.beam, heightAt(above.x, above.z), seconds);
    beat(seconds, above);
    // The moon is behind them, and their faces are what is looked at
    const beam = above?.beam ?? 0;
    alive.color.setRGB(
      1 + night * 0.7 + beam * 0.5,
      1 + night * 0.7 + beam * 1.3,
      1 + night * 0.7 + beam,
    );
    const [leader] = poses;
    if (leader) magpie.follow(leader, escortAt(now), seconds);
  }

  function beat(seconds: number, above: Point3 | null): void {
    const pose: GuestPose =
      since < rideTakesAll
        ? guestAt(since)
        : isEmpty
          ? { is: 'gone', rises: 0, beats: 0 }
          : { is: 'covered', rises: 0, beats: heartbeat(seconds) };
    passenger.show(pose, { above, night, seconds, eye: eye() });
  }

  async function begin(): Promise<void> {
    isWaiting = true;
    onBegin();
    try {
      riders ??= await loadRiders(shapeOf(file, 'move_hood'), alive);
      company.add(...riders.map(({ group }) => group));
    } catch (error) {
      console.warn('They ride without anybody on them', error);
    }
    isWaiting = false;
    since = 0;
    said = 0;
    isEmpty = false;
    onSound('takeOff', bikesPlace);
    onFilm({ shot: (screen) => rideShot(since, screen), score: 'ride' });
  }

  show(0);
  first?.place.updateMatrixWorld(true);
  const isRiding = () => isWaiting || since < rideTakesAll;

  return {
    objects: [
      ...machines,
      ...places.map(({ place }) => place),
      passenger.guest,
      passenger.glow,
      saucer,
      pool,
      magpie.group,
      company,
    ],
    toys: [
      roundToy(
        () => ({
          ...(first?.place.position ?? bikesPlace),
          y: (first?.place.position.y ?? 4) + 0.3,
        }),
        1.5,
        () => {
          if (isStill) onTouch(0);
          else if (!isRiding()) void begin();
        },
      ),
    ],
    onTheRoad: () => (since < rideTakesAll ? onTheRoad(since) : []),
    cowsCross: () => (since < rideTakesAll ? cowsOnTheRoad(since) : 0),
    paint(mood) {
      ({ night } = mood);
    },
    move(elapsed, seconds) {
      if (since > rideTakesAll) {
        beat(seconds, null);
        return;
      }
      const before = since;
      since += elapsed;
      for (const { at, what } of pickUpSounds) {
        if (before < at && since >= at) onSound(what, saucer.position);
      }
      while (since > (lines[said] ?? Infinity)) {
        onTouch(said);
        said += 1;
      }
      isEmpty ||= since > farewell + goodbye.inside;
      show(seconds);
    },
  };
}
