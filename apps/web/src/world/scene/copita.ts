import { copitaRun } from '@bpaz/map-data';
import {
  CatmullRomCurve3,
  CircleGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from 'three';

import { turnTowards } from '../domain/camera.ts';
import { runAndRest } from '../domain/run-and-rest.ts';
import { hinge } from './life/hinge.ts';

const size = 0.82;
const speed = 2.5;
const stride = 1.05;
const wag = 13;

/**
 * How far ahead each leg goes, in parts of a stride: a gallop, the front ones and then the back ones.
 * And its hip, as in `art/pieces/copita.py`.
 */
const legs = [
  { name: 'move_leg-front-left', ahead: 0, hip: [-0.074, 0.33, 0.2] },
  { name: 'move_leg-front-right', ahead: 0.1, hip: [0.074, 0.33, 0.2] },
  { name: 'move_leg-back-left', ahead: 0.52, hip: [-0.074, 0.33, -0.22] },
  { name: 'move_leg-back-right', ahead: 0.62, hip: [0.074, 0.33, -0.22] },
] as const;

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
  shadow.scale.set(0.3, 1, 0.56);
  shadow.position.y = 0.03;
  return shadow;
}

/** Two jumps, when somebody touches her. */
const hop = { lasts: 0.38, times: 2, height: 0.34 } as const;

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

/** Copita: always running, except when she comes back to see if Borja is still there. */
export function createCopita(parts: Group): Copita {
  // Round her own middle: from the neck, her collar comes out of her chest
  const head = parts.getObjectByName('move_head') ?? new Group();
  const tail = hinge(parts, [0, 0.47, -0.31], 'move_tail');
  const limbs = legs.map(({ name, ahead, hip }) => ({ limb: hinge(parts, hip, name), ahead }));
  const group = new Group();
  group.name = 'copita';
  group.scale.setScalar(size);
  group.add(createShadow(), parts);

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
  let trotted = 0;
  let pace = 0;
  let now = 0;
  let jumpedAt = -Infinity;

  /** How high she is, from 0 to 1. */
  function heightAt(seconds: number): number {
    const jumps = (seconds - jumpedAt) / hop.lasts;
    return jumps < hop.times ? Math.abs(Math.sin(jumps * Math.PI)) : 0;
  }

  /** Legs, back, tail and head, for so many metres and with so much effort. */
  function gallop(metres: number, effort: number, seconds: number): void {
    const step = (metres / (stride * size)) * Math.PI * 2;
    for (const { limb, ahead } of limbs) {
      limb.rotation.x = Math.sin(step + ahead * Math.PI * 2) * 0.8 * effort;
    }
    parts.position.y =
      Math.abs(Math.sin(step / 2)) * 0.075 * effort + heightAt(seconds) * hop.height;
    parts.rotation.x = Math.sin(step + 0.6) * 0.09 * effort;
    tail.rotation.z = Math.sin(seconds * wag) * 0.45;
    // At rest she looks at whoever is looking at her
    const calm = Math.max(0, 1 - effort * 2);
    head.rotation.y = calm * 1.05;
    head.rotation.x = Math.sin(step) * 0.07 * effort - calm * 0.08;
  }

  function lap(elapsed: number, seconds: number): void {
    time += elapsed;
    const { distance, effort } = runAndRest(time, laps);
    isResting = effort === 0 && distance === 0;
    const along = distance / laps.lap;
    path.getPointAt(along, group.position);
    path.getTangentAt(along, way);
    group.rotation.y = Math.atan2(way.x, way.z);
    gallop(distance, effort, seconds);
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
    trotted += moved;
    gallop(trotted, Math.min(0.75, pace / speed + Math.min(0.2, pace)), seconds);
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
        pace = 0;
      }
    },
    jump() {
      jumpedAt = now;
    },
  };
}
