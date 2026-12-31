import { copitaRun } from '@bpaz/map-data';
import {
  CatmullRomCurve3,
  CircleGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  Quaternion,
  SkinnedMesh,
  Sphere,
  Vector3,
} from 'three';

import { inHand } from '../../../shared/ui/on-phone.ts';
import { turnTowards } from '../../domain/camera.ts';
import {
  bendOf,
  blend,
  joints,
  jumping,
  legs,
  run as runAt,
  sitting,
  type Stance,
  strideAt,
} from '../../domain/life/dog.ts';
import { runAndRest } from '../../domain/run-and-rest.ts';
import { growHair, layersOfHair } from '../materials/fur.ts';

const size = 0.86;
const speed = 2.5;
const wag = 11;

/** Where her shadow is, not to be mixed with the ground, and she over it, or it would paint her feet. */
const shaded = 0.022;
const onTheGround = 0.024;

/** The shadow of the map is not drawn again for her. She brings her own: a dark spot that fades. */
function createShadow(): Mesh {
  const geometry = new CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  const points = geometry.getAttribute('position').count;
  const colours = new Float32Array(points * 4);
  colours[3] = 0.55;
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 4));
  const shadow = new Mesh(
    geometry,
    new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  );
  shadow.position.y = shaded;
  return shadow;
}

/** Two jumps, when somebody touches her. */
const hop = { lasts: 0.38, times: 2, height: 0.3 } as const;
/** Where she has to be, and where she looks once she is there. */
export interface Beside {
  readonly x: number;
  readonly z: number;
  readonly turn: number;
}

export interface Copita {
  readonly group: Group;
  /** She has come back from her lap, and can go with him. */
  readonly isResting: boolean;
  /** `beside` is where she goes when he takes her for a walk. */
  run(elapsed: number, seconds: number, beside: Beside | null): void;
  jump(): void;
}

const across = new Vector3(1, 0, 0);

/** Her bones by their name. All of them look up, so each one turns round the axes of the map. */
function findBones(whole: Group) {
  const find = (name: string): Object3D => {
    const bone = whole.getObjectByName(`move_${name}`);
    if (!bone) throw new Error(`Copita has no ${name}`);
    return bone;
  };
  const tail = [0, 1, 2, 3].map((part) => {
    const [from, to] = [joints.tail[part], joints.tail[part + 1]];
    const way = new Vector3(
      0,
      (to?.up ?? 0.652) - (from?.up ?? 0),
      (to?.on ?? -0.276) - (from?.on ?? 0),
    );
    // It goes to a side round what is over it, wherever it looks
    return { bone: find(`tail-${part}`), sideways: way.normalize().cross(across) };
  });
  return {
    chest: find('chest'),
    loin: find('loin'),
    neck: find('neck'),
    head: find('head'),
    tail,
    ears: (['left', 'right'] as const).map((side) => ({
      ear: find(`ear-${side}`),
      tip: find(`ear-tip-${side}`),
      aside: side === 'left' ? 1 : -1,
    })),
    limbs: legs.map(({ end, side }) => {
      const parts = end === 'front' ? ['arm', 'forearm', 'paw'] : ['thigh', 'shin', 'foot'];
      const [hip, knee, heel] = parts.map((part) => find(`${part}-${side}`));
      if (!hip || !knee || !heel) throw new Error('A leg has three bones');
      return { hip, knee, heel };
    }),
  };
}

/** Copita: always running, except when she comes back to see if Borja is still there. */
export function createCopita(parts: Group): Copita {
  const skin = parts
    .getObjectsByProperty('isSkinnedMesh', true)
    .find((one) => one instanceof SkinnedMesh);
  if (!(skin instanceof SkinnedMesh)) throw new Error('Copita has come without her skin');
  // Counting where all her points are, bone by bone, costs more than drawing her
  const ball = new Sphere(new Vector3(0, 0.35, 0), 0.75);
  const hair = growHair(skin, inHand() ? layersOfHair.inHand : layersOfHair.plenty);
  for (const one of [skin, hair]) {
    one.boundingSphere = ball;
    one.name = 'coat';
  }
  skin.parent?.add(hair);
  const bones = findBones(parts);
  const rest = bones.chest.position.y;
  const [bends, swings] = [new Quaternion(), new Quaternion()];

  const group = new Group();
  group.name = 'copita';
  group.scale.setScalar(size);
  const shadow = createShadow();
  parts.position.y = onTheGround;
  group.add(shadow, parts);

  const path = new CatmullRomCurve3(
    copitaRun.path.map(([x, z]) => new Vector3(x, copitaRun.height, z)),
    true,
  );
  const laps = { lap: path.getLength(), speed, start: 0.7, rest: 6 };
  const way = new Vector3();
  const home = path.getPointAt(0, new Vector3());
  let mode: 'laps' | 'with him' | 'back' = 'laps';
  /** Of her laps, which stop while she is with him. */
  let time = 0;
  let isResting = true;
  let pace = 0;
  let now = 0;
  let jumpedAt = -Infinity;
  /** Where in her stride she is, and the metres of the last time. */
  let step = 0;
  let ran = 0;
  /** From 0, on her feet, to 1, sitting. */
  let sat = 1;

  /** How high she is, from 0 to 1. */
  function heightAt(seconds: number): number {
    const jumps = (seconds - jumpedAt) / hop.lasts;
    return jumps < hop.times ? Math.abs(Math.sin(jumps * Math.PI)) : 0;
  }

  function stand(stance: Stance): void {
    bones.chest.position.y = rest + stance.up;
    bones.chest.rotation.x = stance.chest;
    bones.loin.rotation.x = stance.loin;
    for (const [index, { hip, knee, heel }] of bones.limbs.entries()) {
      const bend = bendOf(stance, index);
      hip.rotation.x = bend.hip;
      knee.rotation.x = bend.knee;
      heel.rotation.x = bend.heel;
    }
  }

  /** It sweeps the ground when she sits, and it is a flag when she runs. Its tip always comes a bit later. */
  function wagTail({ tail }: Stance, seconds: number, effort: number): void {
    const far = 0.34 - 0.16 * effort;
    for (const [part, { bone, sideways }] of bones.tail.entries()) {
      bends.setFromAxisAngle(across, tail[part] ?? 0);
      swings.setFromAxisAngle(
        sideways,
        Math.sin(seconds * wag - part * 0.6) * far * (part ? 0.5 : 1),
      );
      bone.quaternion.multiplyQuaternions(bends, swings);
    }
  }

  /** What makes her be somebody: she looks at who looks at her, pants, hears things and does not always understand. */
  function lookAround({ neck, head }: Stance, seconds: number, effort: number): void {
    const calm = Math.max(0, 1 - effort * 2);
    const wonders = Math.max(0, Math.sin(seconds * 0.37 + 1) - 0.72) * 1.1 * calm;
    bones.neck.rotation.set(neck + Math.sin(seconds * 1.1) * 0.02 * calm, calm * 0.42, 0);
    bones.head.rotation.set(
      head - calm * 0.05 + Math.sin(seconds * 13) * 0.012 * calm,
      calm * 0.52,
      wonders,
    );
    const hears = Math.max(0, Math.sin(seconds * 0.9) - 0.93) * 5 * calm;
    for (const { ear, tip, aside } of bones.ears) {
      // At each stride they stay behind, and then they fall
      const flaps = Math.max(0, Math.sin(step + 0.9 + aside * 0.15)) * effort;
      ear.rotation.z = aside * (flaps * 0.42 + (aside > 0 ? hears * 0.7 : 0));
      tip.rotation.z = aside * (flaps * 0.5 + (aside > 0 ? hears * 0.3 : 0));
      ear.rotation.x = -flaps * 0.35;
    }
  }

  /** All of her, after so many metres and with so much effort. */
  function gallop(metres: number, effort: number, elapsed: number, seconds: number): void {
    step += (metres / (strideAt(effort) * size)) * Math.PI * 2;
    const height = heightAt(seconds);
    // She takes her time to sit, and none to leave. Nobody jumps sitting
    sat +=
      effort > 0 || height > 0
        ? -sat * (1 - Math.exp(-elapsed * 14))
        : (1 - sat) * (1 - Math.exp(-elapsed * 3.6));
    if (sat > 0.999) sat = 1;
    const stance = jumping(blend(runAt(step, effort), sitting, sat), height * hop.height);
    stand(stance);
    // Sitting she takes less room
    shadow.scale.set(0.3, 1, 0.54 - 0.13 * sat);
    wagTail(stance, seconds, effort);
    lookAround(stance, seconds, effort);
  }

  function lap(elapsed: number, seconds: number): void {
    time += elapsed;
    const { distance, effort } = runAndRest(time, laps);
    isResting = effort === 0 && distance === 0;
    const along = distance / laps.lap;
    path.getPointAt(along, group.position);
    path.getTangentAt(along, way);
    group.rotation.y = Math.atan2(way.x, way.z);
    gallop(Math.max(0, distance - ran), effort, elapsed, seconds);
    ran = distance;
  }

  /** To where she has to be: faster the farther it is, and at his pace once she is there. */
  function trot({ x, z, turn }: Beside, elapsed: number, seconds: number): number {
    way.set(x - group.position.x, 0, z - group.position.z);
    const left = way.length();
    pace += (Math.min(speed, left * 3.2) - pace) * (1 - Math.exp(-elapsed * 7));
    const moved = Math.min(left, pace * elapsed);
    if (left > 1e-4) group.position.addScaledVector(way, moved / left);
    const wanted = pace > 0.25 ? Math.atan2(way.x, way.z) : turn;
    group.rotation.y += turnTowards(group.rotation.y, wanted) * (1 - Math.exp(-elapsed * 8));
    const effort = pace < 0.06 ? 0 : Math.min(0.9, pace / speed + Math.min(0.2, pace));
    gallop(moved, effort, elapsed, seconds);
    return left;
  }

  lap(0, 0);
  return {
    group,
    get isResting() {
      return mode === 'laps' && isResting;
    },
    run(elapsed, seconds, beside) {
      now = seconds;
      if (beside) mode = 'with him';
      else if (mode === 'with him') mode = 'back';
      if (mode === 'laps') lap(elapsed, seconds);
      else if (beside) trot(beside, elapsed, seconds);
      else {
        path.getTangentAt(0, way);
        const turn = Math.atan2(way.x, way.z);
        if (trot({ x: home.x, z: home.z, turn }, elapsed, seconds) > 0.03) return;
        mode = 'laps';
        time = 0;
        ran = 0;
        pace = 0;
      }
    },
    jump() {
      jumpedAt = now;
    },
  };
}
