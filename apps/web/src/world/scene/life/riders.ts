import {
  type BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  type MeshLambertMaterial,
  Object3D,
} from 'three';

import { cyclingAt, riderSize, runningAt, wavingAt } from '../../domain/life/cycling.ts';
import { body, mixPoses, type Pose } from '../../domain/life/pose.ts';
import type { RiderPose } from '../../domain/life/ride.ts';
import { loadModel } from '../land/load-layer.ts';
import { createFigure, type Figure } from './figure.ts';
import { shapeOf } from './moving.ts';

/** The names that `figure.ts` looks for, and the ones that the crowd has for the same. */
const fromTheCrowd = {
  move_shirt: 'chest',
  move_body: 'legs',
  move_head: 'head',
  'move_arm-left': 'arm-left',
  'move_arm-right': 'arm-right',
  'move_forearm-left': 'forearm-left',
  'move_forearm-right': 'forearm-right',
} as const;

/** What each friend wears on top and below, and their hair. */
const friends = [
  ['young', '#2c4f8f', '#39424e', '#2c1d14'],
  ['bearded', '#3f6f4f', '#4a4238', '#6b4526'],
  ['sporty', '#d29a35', '#2f3a4c', '#1e1713'],
] as const;
const redOfHisHoodie = '#b0261f';

type Paint = (r: number, g: number, b: number) => readonly [number, number, number];

/** The same shape with other colours. */
function dyed(shape: BufferGeometry, paint: Paint): BufferGeometry {
  const from = shape.getAttribute('color');
  const colours = new Float32Array(from.count * 3);
  for (let index = 0; index < from.count; index++) {
    colours.set(paint(from.getX(index), from.getY(index), from.getZ(index)), index * 3);
  }
  shape.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return shape;
}

const times = (ink: readonly number[], amount: number): readonly [number, number, number] => [
  (ink[0] ?? 0) * amount,
  (ink[1] ?? 0) * amount,
  (ink[2] ?? 0) * amount,
];

/** What the crowd has painted in pure red, green and blue is what each one brings. See `crowd.py`. */
function dressed(top: string, below: string, hair: string): Paint {
  const inks = [top, below, hair].map((code) => new Color(code).toArray());
  const [topInk = [0, 0, 0], legsInk = [0, 0, 0], hairInk = [0, 0, 0]] = inks;
  return (r, g, b) => {
    if (r > 0.12 && g + b < 0.06) return times(topInk, r * 2);
    if (g > 0.12 && r + b < 0.06) return times(legsInk, g * 2);
    if (b > r * 0.55 + 0.02 && g < b * 0.8) {
      const skin = r * 0.39;
      const [x, y, z] = times(hairInk, (b - skin) * 1.7);
      return [r + x, g + y, skin + z];
    }
    return [r, g, b];
  };
}

/** His sweatshirt is grey, and for this one he took the red one. */
function inRed(): Paint {
  const [red = 0, green = 0, blue = 0] = new Color(redOfHisHoodie).toArray();
  return (r, g, b) => {
    const isGrey = Math.max(r, g, b) - Math.min(r, g, b) < 0.05 && r > 0.12 && r < 0.5;
    return isGrey ? [red * r * 3.4, green * r * 3.4, blue * r * 3.4] : [r, g, b];
  };
}

export interface Rider {
  readonly group: Group;
  /** Where the bike has its seat, and what they do. Null when they are not there. */
  show(pose: RiderPose | null, on: Moment): void;
}

interface Moment {
  readonly seat: Object3D;
  readonly crank: number;
  readonly seconds: number;
  readonly heightAt: (x: number, z: number) => number;
}

/** Metres of two steps, running. */
const stride = 1.7;

function createRider(figure: Figure, parts: Group, index: number): Rider {
  const group = new Group();
  group.add(parts);
  group.visible = false;
  const standing = new Object3D();
  const onFoot = (pose: RiderPose, steps: number, seconds: number): Pose =>
    mixPoses(wavingAt(seconds, pose.waves, index), runningAt(steps), pose.effort);
  return {
    group,
    show(pose, { seat, crank, seconds, heightAt }) {
      group.visible = pose !== null;
      if (!pose) return;
      const { x, z, turn, mounted, run, effort } = pose;
      const steps = (run / stride) * Math.PI * 2;
      standing.position.set(
        x,
        heightAt(x, z) + 0.02 + Math.abs(Math.sin(steps)) * 0.06 * effort,
        z,
      );
      standing.rotation.y = turn;
      seat.matrixWorld.decompose(group.position, group.quaternion, group.scale);
      group.scale.setScalar(riderSize);
      group.position.lerp(standing.position, 1 - mounted);
      group.quaternion.slerp(standing.quaternion, 1 - mounted);
      // The leg goes over the bar
      group.position.y += Math.sin(mounted * Math.PI) * 0.16;
      const now = mixPoses(onFoot(pose, steps, seconds), cyclingAt(crank), mounted);
      figure.take(now, steps, effort * 1.4 * (1 - mounted));
      figure.head.rotation.set(-now.pitch, now.yaw, 0);
    },
  };
}

/** Borja, in his red sweatshirt, and three friends who are nobody in particular. */
export async function loadRiders(
  hood: BufferGeometry,
  skin: MeshLambertMaterial,
): Promise<readonly Rider[]> {
  const [himself, crowd] = await Promise.all([loadModel('borja'), loadModel('crowd')]);
  const personOf = (shapes: Readonly<Record<string, BufferGeometry>>) => {
    const parts = new Group();
    for (const [name, shape] of Object.entries(shapes)) {
      const part = new Mesh(shape, skin);
      part.name = name;
      parts.add(part);
    }
    return { parts, figure: createFigure(parts) };
  };
  const names = Object.entries(fromTheCrowd);
  const red = inRed();
  const borja = personOf(
    Object.fromEntries(
      names.map(([name]) => {
        const shape = shapeOf(himself, name);
        return [name, name === 'move_head' || name === 'move_body' ? shape : dyed(shape, red)];
      }),
    ),
  );
  const { r, g, b } = new Color(redOfHisHoodie);
  const cover = new Mesh(
    dyed(hood, () => [r, g, b]),
    skin,
  );
  cover.position.y = -body.neck;
  borja.figure.head.add(cover);
  const others = friends.map(([kind, top, below, hair]) =>
    personOf(
      Object.fromEntries(
        names.map(([name, part]) => [
          name,
          dyed(shapeOf(crowd, `move_${kind}-${part}`), dressed(top, below, hair)),
        ]),
      ),
    ),
  );
  return [borja, ...others].map(({ figure, parts }, index) => createRider(figure, parts, index));
}
