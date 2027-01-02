import type { SecretId } from '@bpaz/contracts';
import {
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  TorusGeometry,
} from 'three';

import { portraitOf } from '../../domain/life/portrait.ts';
import {
  type Appearance,
  appearances,
  type CreatureId,
  dolphinsAt,
  isFree,
  nautilusAt,
  needs,
  nextToCome,
  octopusAt,
  type OnTheWater,
  waterOf,
  whaleAt,
  whenCalled,
  type WhoIsIn,
  yieldsTo,
} from '../../domain/life/sea-creatures.ts';
import { roams } from '../camera/lookout.ts';
import { type Extension, extendMaterial } from '../materials/extend-material.ts';
import type { Mood } from '../sky/moods.ts';
import { type Moving, shapeOf } from './moving.ts';
import { roundToy, type Toy, toyWhile } from './toys.ts';
import { createFoam, createSpout, createWake } from './water.ts';

/** In front of the beach of the lighthouse. */
const bottlePlace = { x: -45.5, y: 0.05, z: -5 };
/** Seconds until the first one comes, and between one and the next. */
const patience = { first: 9, least: 24, most: 55, noRoom: 3, called: 1.2 } as const;
const arms = 8;

const clock = { value: 0 };

/** An arm of the octopus is modelled straight, nine metres of it, and here it curls. */
const curls: Extension = {
  name: 'curls',
  uniforms: { curlClock: clock },
  vertexHead: 'uniform float curlClock;',
  vertexBody: `{
    float along = clamp(position.y / 9.0, 0.0, 1.0);
    float own = instanceMatrix[3].x * 2.3 + instanceMatrix[3].z * 1.7;
    float curl = 2.6 + 0.9 * sin(curlClock * 0.9 + own);
    vec2 middle = vec2(0.0);
    for (int step = 0; step < 8; step++) {
      float bend = pow((float(step) + 0.5) / 8.0 * along, 1.7) * curl;
      middle += vec2(cos(bend), sin(bend)) * position.y / 8.0;
    }
    float turn = pow(along, 1.7) * curl;
    float swing = sin(curlClock * 1.2 + own + along * 4.0) * along * along * 1.1;
    transformed = vec3(
      position.x + swing,
      middle.x - position.z * sin(turn),
      middle.y + position.z * cos(turn));
    vec3 bent = vec3(
      normal.x,
      normal.y * cos(turn) - normal.z * sin(turn),
      normal.y * sin(turn) + normal.z * cos(turn));
    vNormal = normalize(normalMatrix * mat3(instanceMatrix) * bent);
  }`,
};

/** Nobody jumps as stiff as a board: an arroaz bends as a bow, and its tail beats on its own. */
const arches: Extension = {
  name: 'arches',
  // How much it bends in each metre, and where its tail is in its beat
  vertexHead: 'attribute vec2 bending;',
  vertexBody: `{
    float bend = abs(bending.x) < 0.001 ? 0.001 : bending.x;
    float turn = position.x * bend;
    float tail = max(0.0, -0.2 - position.x);
    transformed = vec3(
      sin(turn) / bend + position.y * sin(turn),
      (cos(turn) - 1.0) / bend + position.y * cos(turn) + bending.y * tail * tail * 0.34,
      position.z);
    vec3 bent = vec3(
      normal.x * cos(turn) + normal.y * sin(turn),
      normal.y * cos(turn) - normal.x * sin(turn),
      normal.z);
    vNormal = normalize(normalMatrix * mat3(instanceMatrix) * bent);
  }`,
};

/** Portholes, and the two eyes of its tower. */
const nautilusLights = [
  { at: [1.7, 0.28, 0.91], turn: [0, 0], size: 0.27 },
  { at: [1.7, 0.28, -0.91], turn: [0, Math.PI], size: 0.27 },
  { at: [0.56, 1.42, 0.37], turn: [-0.4, 0], size: 0.1 },
  { at: [0.84, 1.42, 0.37], turn: [-0.4, 0], size: 0.1 },
] as const;
/** Hoops of brass round its hull. */
const hoops = 7;

interface Options {
  /** Where whoever floats will be, so many seconds from now. */
  readonly boatsIn: WhoIsIn;
  /** Whether somebody is looking at that water. */
  readonly isSeen: (water: OnTheWater) => boolean;
  /** Only what does not move by itself. */
  readonly calm: boolean;
  readonly onTouch: (who: SecretId, saying: number) => void;
  /** A ship is on its way out, with the camera on it: the sea is all for it. */
  readonly isTaken: () => boolean;
  /** It is on its way up. */
  readonly onRise: (who: CreatureId) => void;
  readonly onSound: (sound: 'breath' | 'splash', at: OnTheWater) => void;
}

export interface SeaCreatures extends Moving {
  readonly toys: readonly Toy[];
  /** Somebody has come only to see this one. Null when they have gone. */
  summon(who: CreatureId | null): void;
  /** A boat leaves now, and it does not wait: who is in its way goes under. */
  makeWay(boatIn: WhoIsIn): void;
}

/** Seconds of a scene until who was in the sea goes. */
const makesRoom = 2.2;

/**
 * Whale, dolphins, octopus and Nautilus. One at a time, each one in its water, and never where a boat
 * is going to be. And a bottle, which is always there.
 */
export function createSeaCreatures(
  parts: Group,
  { boatsIn, isSeen, calm, isTaken, onTouch, onRise, onSound }: Options,
): SeaCreatures {
  const foam = { value: new Color('#e9f6f4') };
  const strength = { value: 0 };
  const breath = { value: 0 };
  const water = { foam, seconds: clock, strength };
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const meshOf = (name: string, material = skin) => new Mesh(shapeOf(parts, name), material);

  const whale = new Group();
  const whaleBody = meshOf('move_whale');
  const fluke = meshOf('move_fluke');
  fluke.position.set(-5.12, 0.12, 0);
  whaleBody.add(fluke);
  const spout = createSpout({ foam, seconds: clock, strength: breath });
  spout.position.set(2.2, 0.2, 0);
  whale.add(whaleBody, spout);

  const dolphins = new Group();
  const pod = [0, 1, 2].map(() => {
    const froth = { value: 0 };
    const splash = createFoam(1.5, { foam, seconds: clock, strength: froth });
    dolphins.add(splash);
    return { splash, froth, place: new Object3D() };
  });
  const dolphinSkin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(dolphinSkin, [arches]);
  const bodies = new InstancedMesh(shapeOf(parts, 'move_dolphin'), dolphinSkin, pod.length);
  const bending = new InstancedBufferAttribute(new Float32Array(pod.length * 2), 2);
  bodies.geometry.setAttribute('bending', bending);
  roams(bodies);
  dolphins.add(bodies);

  const octopus = new Group();
  const head = meshOf('move_octopus');
  const armSkin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(armSkin, [curls]);
  const limbs = new InstancedMesh(shapeOf(parts, 'move_arm'), armSkin, arms);
  const limb = new Object3D();
  for (let arm = 0; arm < arms; arm++) {
    const angle = (arm / arms) * Math.PI * 2 + 0.39;
    const far = 2.5 + (arm % 2) * 0.7;
    limb.position.set(Math.sin(angle) * far, -0.6, Math.cos(angle) * far);
    limb.rotation.y = angle + ((arm % 3) - 1) * 0.35;
    limb.scale.setScalar(0.72 + ((arm * 37) % 10) * 0.036);
    limb.updateMatrix();
    limbs.setMatrixAt(arm, limb.matrix);
  }
  roams(limbs);
  octopus.add(head, limbs);

  const nautilus = new Group();
  nautilus.scale.setScalar(0.92);
  const lamp = new MeshBasicMaterial({ color: '#000' });
  for (const { at, turn, size } of nautilusLights) {
    const light = new Mesh(new CircleGeometry(size, 18), lamp);
    light.position.set(at[0], at[1], at[2]);
    light.rotation.set(turn[0], turn[1], 0);
    nautilus.add(light);
  }
  const wake = createWake(12, foam, clock);
  const brass = new InstancedMesh(
    new TorusGeometry(1, 0.034, 5, 26).rotateY(Math.PI / 2),
    new MeshLambertMaterial({ color: '#b98a3a' }),
    hoops,
  );
  for (let hoop = 0; hoop < hoops; hoop++) {
    const wide = 0.64 + 0.33 * Math.sin(((hoop + 0.6) / hoops) * 3.1);
    brass.setMatrixAt(
      hoop,
      new Matrix4().makeScale(1, wide, wide).setPosition(-2.6 + hoop * 0.86, 0, 0),
    );
  }
  // Both are made of flat plates, and where each one looks does not travel
  const plates = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
    flatShading: true,
  });
  nautilus.add(meshOf('move_nautilus', plates), brass, wake);

  const bottle = meshOf('move_bottle', plates);
  bottle.scale.setScalar(1.5);
  bottle.position.set(bottlePlace.x, bottlePlace.y, bottlePlace.z);
  bottle.rotation.set(0.5, 0, 1.05);

  const boil = { whale: createFoam(4.6, water), octopus: createFoam(8.5, water) };
  const groups: Readonly<Record<CreatureId, Group>> = { whale, dolphins, octopus, nautilus };
  const everybody = [...Object.values(groups), ...Object.values(boil)];
  for (const one of everybody) one.visible = false;

  let up: Appearance | null = null;
  let called: CreatureId | null = null;
  let last: CreatureId | null = null;
  let since = 0;
  /** Seconds that it has given up to let a boat go by. */
  let skipped = 0;
  /** Seconds that the sea has been for somebody else. */
  let taken = 0;
  let waiting: number = patience.first;
  let notes = 0;
  let hasBreathed = false;
  let inTheAir = 0;

  function leave(): void {
    for (const one of everybody) one.visible = false;
    if (up) last = up.who;
    up = null;
    // Somebody is there only to see it: it comes back soon
    waiting = called
      ? patience.noRoom
      : patience.least + Math.random() * (patience.most - patience.least);
  }

  function showWhale({ x, z, heading }: Appearance): void {
    const pose = whaleAt(since);
    if (!pose) return;
    const at = waterOf({ who: 'whale', x, z, heading }, since);
    whale.position.set(at.x, 0, at.z);
    whale.rotation.y = heading;
    whaleBody.position.y = pose.y;
    whaleBody.rotation.z = pose.tilt;
    fluke.rotation.z = pose.fluke;
    breath.value = pose.blow;
    strength.value = pose.foam;
    boil.whale.visible = true;
    boil.whale.position.set(at.x, 0.12, at.z);
    if (pose.blow > 0.1 && !hasBreathed) onSound('breath', at);
    hasBreathed = pose.blow > 0.1;
  }

  function showDolphins({ x, z, heading }: Appearance): void {
    const poses = dolphinsAt(since);
    const jumping = poses.filter(({ isOut }) => isOut).length;
    if (jumping < inTheAir) onSound('splash', waterOf({ who: 'dolphins', x, z, heading }, since));
    inTheAir = jumping;
    const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
    for (const [index, { splash, froth, place }] of pod.entries()) {
      const pose = poses[index];
      if (!pose) continue;
      const { ahead, aside, y, tilt, bend, beat } = pose;
      const put = (one: Object3D, far: number, high: number) => {
        one.position.set(x + cos * far - sin * aside, high, z - sin * far - cos * aside);
      };
      put(place, ahead, y);
      place.rotation.set(0, heading, tilt, 'YXZ');
      place.updateMatrix();
      bodies.setMatrixAt(index, place.matrix);
      bending.setXY(index, bend, beat);
      put(splash, pose.splash.ahead, 0.12);
      froth.value = pose.splash.strength;
      splash.visible = pose.splash.strength > 0;
    }
    bodies.instanceMatrix.needsUpdate = true;
    bending.needsUpdate = true;
  }

  function showOctopus({ x, z, heading }: Appearance, seconds: number): void {
    const pose = octopusAt(since + skipped);
    if (!pose) return;
    octopus.position.set(x, pose.y + Math.sin(seconds * 0.8) * 0.12, z);
    octopus.rotation.y = heading + Math.sin(seconds * 0.21) * 0.35;
    const breathes = Math.sin(seconds * 1.5);
    head.scale.set(1 + breathes * 0.025, 1 - breathes * 0.02, 1);
    strength.value = pose.foam;
    boil.octopus.visible = true;
    boil.octopus.position.set(x, 0.12, z);
  }

  function showNautilus(seconds: number): void {
    const pose = nautilusAt(since, skipped);
    if (!pose) return;
    nautilus.position.set(pose.x, pose.y + Math.sin(seconds * 0.9) * 0.06, pose.z);
    nautilus.rotation.set(0, pose.turn, pose.tilt);
    wake.visible = pose.isUp;
  }

  const middleOf: Readonly<Record<CreatureId, () => { x: number; y: number; z: number }>> = {
    whale: () => ({ x: whale.position.x, y: 0.4, z: whale.position.z }),
    dolphins: () => pod[1]?.place.position ?? dolphins.position,
    octopus: () => ({ x: octopus.position.x, y: octopus.position.y + 3, z: octopus.position.z }),
    nautilus: () => nautilus.position,
  };
  const size: Readonly<Record<CreatureId, number>> = {
    whale: 3.4,
    dolphins: 2.2,
    octopus: 5,
    nautilus: 3.4,
  };
  const toyOf = (who: CreatureId): Toy =>
    toyWhile(
      () => up?.who === who,
      roundToy(middleOf[who], size[who], () => {
        onTouch(who, 0);
      }),
    );

  function show(seconds: number): void {
    if (!up) return;
    if (up.who === 'whale') showWhale(up);
    else if (up.who === 'dolphins') showDolphins(up);
    else if (up.who === 'octopus') showOctopus(up, seconds);
    else showNautilus(seconds);
  }

  /** A machine that cannot keep up has little that moves, but who is called does. Who asks for less movement has nothing. */
  let moves = false;
  /** Nothing moves: who has been called is there, as in a photograph, and nobody else. */
  function hold(): void {
    if (!calm || moves) return;
    if (up && up.who !== called) leave();
    if (!called || up) return;
    up = whenCalled[called];
    since = portraitOf(called);
    skipped = 0;
    groups[called].visible = true;
    hasBreathed = true;
    show(0);
  }

  return {
    objects: [...everybody, bottle],
    toys: [
      toyOf('whale'),
      toyOf('dolphins'),
      toyOf('octopus'),
      toyOf('nautilus'),
      roundToy(
        () => bottlePlace,
        0.6,
        () => {
          onTouch('bottle', notes++);
        },
      ),
    ],
    makeWay(boatIn) {
      if (up) skipped += yieldsTo(boatIn, up, since, skipped);
    },
    summon(who) {
      if (who === called) return;
      called = who;
      if (!who || up?.who === who) return;
      if (up) leave();
      waiting = patience.called;
    },
    paint({ night, seaFoam }: Mood) {
      foam.value.copy(seaFoam);
      lamp.color.set('#ffd890').multiplyScalar(0.35 + night * 0.65);
      hold();
    },
    look: hold,
    move(elapsed, seconds) {
      clock.value = seconds;
      bottle.position.y = bottlePlace.y + Math.sin(seconds * 1.3) * 0.07;
      bottle.rotation.set(
        0.5 + Math.sin(seconds * 0.9) * 0.16,
        seconds * 0.1,
        1.05 + Math.sin(seconds * 1.1) * 0.14,
      );
      moves = true;
      if (calm && !called) return;
      if (isTaken()) {
        taken += elapsed;
        // By then the camera is somewhere else, and nobody sees who was here go
        if (up && taken > makesRoom) leave();
        if (!up) return;
      } else taken = 0;
      if (!up) {
        waiting -= elapsed;
        if (waiting > 0) return;
        const free = (called ? [whenCalled[called]] : appearances).filter((one) =>
          isFree(one, boatsIn),
        );
        up = called ? (free[0] ?? null) : nextToCome(free, isSeen, last, Math.random());
        since = 0;
        skipped = 0;
        if (up) {
          groups[up.who].visible = true;
          onRise(up.who);
        } else waiting = patience.noRoom;
        return;
      }
      since += elapsed;
      if (since + skipped > needs[up.who].lasts) leave();
      else show(seconds);
    },
  };
}
