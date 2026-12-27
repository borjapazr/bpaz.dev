import { Group, type Object3D, Vector3 } from 'three';

import { glanceAt, handUp } from '../domain/life/greeting.ts';
import { hinge } from './life/hinge.ts';
import type { Mood } from './moods.ts';

/** Where he stands: in his square, looking at the way in. */
const spot = { x: 36.6, y: 4.61, z: 0.1, turn: -0.3 } as const;
const size = 1.35;
const eyes = 0.8 * size;
/** From here on somebody has come to see him, and from there on they have gone. */
const comesNear = 17;
const goesAway = 24;
/** From this much rain he puts on his raincoat, the yellow one. */
const getsWet = 0.3;

export interface Borja {
  readonly group: Group;
  paint(mood: Mood): void;
  live(elapsed: number, seconds: number, eye: Vector3): void;
}

/** An arm that hangs from its shoulder and bends at its elbow, in short sleeves or in the raincoat. */
function createArm(parts: Group, side: 'left' | 'right') {
  const way = side === 'left' ? 1 : -1;
  const shoulder = hinge(parts, [way * 0.128, 0.603, 0], `move_arm-${side}`);
  const elbow = new Group();
  elbow.position.set(0, -0.155, 0);
  shoulder.add(elbow);
  const inShirt = shoulder.children.filter((one) => one !== elbow);
  const inCoat: Object3D[] = [];
  for (const [joint, name, clothes] of [
    [elbow, 'forearm', inShirt],
    [shoulder, 'sleeve', inCoat],
    [elbow, 'cuff', inCoat],
  ] as const) {
    const part = parts.getObjectByName(`move_${name}-${side}`);
    if (!part) continue;
    joint.attach(part);
    clothes.push(part);
  }
  return {
    wear(raincoat: boolean): void {
      for (const part of inShirt) part.visible = !raincoat;
      for (const part of inCoat) part.visible = raincoat;
    },
    /** Away from the body, forward, and how much the elbow bends forward and inwards. */
    put(away: number, forward: number, bend: number, inwards: number): void {
      shoulder.rotation.set(-forward, 0, way * away);
      elbow.rotation.set(-bend, 0, -way * inwards);
    },
  };
}

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** Borja, in his square: he looks at whoever comes and says hello. When it rains, in a yellow raincoat. */
export function createBorja(parts: Group): Borja {
  const part = (name: string): Object3D => parts.getObjectByName(name) ?? new Group();
  const head = hinge(parts, [0, 0.672, 0], 'move_head');
  const [shirt, coat] = [part('move_shirt'), part('move_coat')];
  const [left, right] = [createArm(parts, 'left'), createArm(parts, 'right')];
  const group = new Group();
  group.position.set(spot.x, spot.y, spot.z);
  group.rotation.y = spot.turn;
  group.scale.setScalar(size);
  group.add(parts);

  const face = { ...spot, y: spot.y + eyes };
  const place = new Vector3(face.x, face.y, face.z);
  let near = 0;
  let turned = 0;

  function dress(raincoat: boolean): void {
    coat.visible = raincoat;
    shirt.visible = !raincoat;
    left.wear(raincoat);
    right.wear(raincoat);
  }

  function pose(up: number, seconds: number): void {
    left.put(0.3, -0.2, 0.62, 0.62);
    right.put(
      mix(0.12, 2.42, up),
      mix(0.04, 0.12, up),
      mix(0.2, 0.18, up),
      mix(0.03, -0.42 + Math.sin(seconds * 9) * 0.34, up),
    );
    // Nobody is as still as a post
    parts.scale.y = 1 + Math.sin(seconds * 1.7) * 0.003;
    parts.rotation.z = Math.sin(seconds * 0.6) * 0.008;
  }

  dress(false);
  pose(0, 0);
  return {
    group,
    paint({ rain }) {
      dress(rain > getsWet);
    },
    live(elapsed, seconds, eye) {
      const away = eye.distanceTo(place);
      if (away < comesNear) near += elapsed;
      else if (away > goesAway) near = 0;
      const up = handUp(near);
      pose(up, seconds);
      const { yaw, pitch } = glanceAt(eye, face);
      const amount = 1 - Math.exp(-elapsed * 3.5);
      turned += (yaw - turned) * amount;
      // The head goes first, and the rest of the body follows a little
      group.rotation.y = spot.turn + turned * 0.35;
      head.rotation.y = turned * 0.65;
      head.rotation.x += (-pitch * 0.8 - head.rotation.x) * amount;
      head.rotation.z = up * 0.07;
    },
  };
}
