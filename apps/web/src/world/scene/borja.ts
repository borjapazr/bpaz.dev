import { borjaWalk } from '@bpaz/map-data';
import {
  CatmullRomCurve3,
  DoubleSide,
  Group,
  Mesh,
  MeshLambertMaterial,
  type Object3D,
  Vector3,
} from 'three';

import { turnTowards } from '../domain/camera.ts';
import { glanceAt, handUp } from '../domain/life/greeting.ts';
import { createWalk, type Outing } from '../domain/life/outing.ts';
import { createRoute, type OnRoute } from '../domain/life/route.ts';
import { type Extension, extendMaterial } from './extend-material.ts';
import { hinge } from './life/hinge.ts';
import { shapeOf } from './life/moving.ts';
import { createShade } from './life/shade.ts';
import type { Mood } from './moods.ts';
import { streetLight } from './street-light.ts';

/** Where he stands: in his square, looking at the way in. */
const spot = { x: 36.6, y: 4.61, z: 0.1, turn: -0.3 } as const;
const size = 1.35;
const eyes = 0.8 * size;
/** From here on somebody has come to see him, and from there on they have gone. */
const comesNear = 17;
const goesAway = 24;
/** From this much rain he puts on his raincoat, the yellow one. */
const getsWet = 0.3;
/** Metres of two steps. */
const stride = 1.02;
/** On which side of him Copita goes: the one of the fountain, where there is nothing in her way. */
const besideHim = 0.62;

export interface Borja {
  readonly group: Group;
  /** Where she has to be to go with him. Null when he is in his place. */
  readonly beside: OnRoute | null;
  paint(mood: Mood): void;
  /** True when his shadow has to be drawn again: he has just left, or has just come back. */
  live(elapsed: number, seconds: number, eye: Vector3, canLeave: boolean): boolean;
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

/**
 * Both legs are one piece, modelled standing. They bend at the hip and at the knee, each one on its side
 * of the middle: the trousers stretch a bit where they meet, as trousers do.
 */
function createLegs(parts: Group) {
  const steps = { value: new Vector3() };
  const walking: Extension = {
    name: 'walking-legs',
    uniforms: { steps },
    vertexHead: `uniform vec3 steps;
      vec3 swing(vec3 at, float height, float angle) {
        float c = cos(angle); float s = sin(angle); float y = at.y - height;
        return vec3(at.x, height + y * c - at.z * s, y * s + at.z * c);
      }`,
    vertexBody: `{
      float side = position.x > 0.0 ? 1.0 : -1.0;
      float own = smoothstep(0.44, 0.3, position.y) * smoothstep(0.0, 0.03, abs(position.x));
      float knee = side > 0.0 ? steps.y : steps.z;
      vec3 shin = swing(position, 0.2, knee * smoothstep(0.24, 0.16, position.y));
      transformed = swing(shin, 0.4, -steps.x * side * own);
    }`,
  };
  const standing = parts.getObjectByName('move_body');
  const shape = shapeOf(parts, 'move_body');
  standing?.removeFromParent();
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [walking, streetLight]);
  parts.add(new Mesh(shape, skin));
  return (phase: number, effort: number): void => {
    // A knee bends while its leg goes forward
    const [left, right] = [Math.cos(phase), -Math.cos(phase)].map((ahead) => Math.max(0, ahead));
    steps.value.set(
      Math.sin(phase) * 0.52 * effort,
      (left ?? 0) * 0.85 * effort,
      (right ?? 0) * 0.85 * effort,
    );
  };
}

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

function wayRound() {
  const curve = new CatmullRomCurve3(
    borjaWalk.map(([x, z]) => new Vector3(x, spot.y, z)),
    true,
  );
  const points = curve.getSpacedPoints(80).slice(0, -1);
  return createRoute(
    points.flatMap(({ x, y, z }) => [x * 100, y * 100, z * 100]),
    true,
  );
}

/**
 * Borja, in his square: he looks at whoever comes and says hello. When nobody does he goes for a walk
 * round the fountain, and when it rains he stays, in a yellow raincoat.
 */
export function createBorja(parts: Group): Borja {
  const part = (name: string): Object3D => parts.getObjectByName(name) ?? new Group();
  const step = createLegs(parts);
  const head = hinge(parts, [0, 0.672, 0], 'move_head');
  const [shirt, coat] = [part('move_shirt'), part('move_coat')];
  const [left, right] = [createArm(parts, 'left'), createArm(parts, 'right')];
  const shade = createShade(1, 0.62, 0.5);
  shade.visible = false;
  const group = new Group();
  group.position.set(spot.x, spot.y, spot.z);
  group.rotation.y = spot.turn;
  group.scale.setScalar(size);
  group.add(parts, shade);

  const way = wayRound();
  const walk = createWalk(way.length);
  const place = new Vector3(spot.x, spot.y + eyes, spot.z);
  let beside: OnRoute | null = null;
  let wasOut = false;
  let isRaining = false;
  let near = 0;
  let turned = 0;
  let facing: number = spot.turn;

  function dress(raincoat: boolean): void {
    coat.visible = raincoat;
    shirt.visible = !raincoat;
    left.wear(raincoat);
    right.wear(raincoat);
  }

  function pose(up: number, seconds: number, phase: number, effort: number): void {
    const swing = Math.sin(phase) * 0.42;
    step(phase, effort);
    left.put(
      mix(0.3, 0.12, effort),
      mix(-0.2, -swing, effort),
      mix(0.62, 0.3, effort),
      mix(0.62, 0.05, effort),
    );
    right.put(
      mix(0.12, 2.42, up),
      mix(0.04 + swing * effort, 0.12, up),
      mix(0.2, 0.18, up),
      mix(0.03, -0.42 + Math.sin(seconds * 9) * 0.34, up),
    );
    // Nobody is as still as a post
    parts.scale.y = 1 + Math.sin(seconds * 1.7) * 0.003;
    parts.rotation.z = Math.sin(seconds * 0.6) * 0.008 + Math.cos(phase) * 0.022 * effort;
    parts.position.y = Math.abs(Math.sin(phase)) * -0.012 * effort;
  }

  /** The shadow of the map is not drawn again at each step: on his way he takes his own. */
  function changeShadow(isOut: boolean): void {
    shade.visible = isOut;
    parts.traverse((one) => {
      one.castShadow = !isOut;
    });
    wasOut = isOut;
  }

  function stand({ metres, isOut }: Outing): void {
    const here = isOut ? way.at(metres) : null;
    group.position.set(here?.x ?? spot.x, spot.y, here?.z ?? spot.z);
    place.set(group.position.x, spot.y + eyes, group.position.z);
    if (!here) {
      beside = null;
      return;
    }
    // The route says where the front of a car goes, and he looks out of its side
    const turn = here.turn + Math.PI / 2;
    beside = {
      ...here,
      turn,
      x: here.x - Math.cos(turn) * besideHim,
      z: here.z + Math.sin(turn) * besideHim,
    };
  }

  dress(false);
  pose(0, 0, 0, 0);
  parts.traverse((one) => {
    one.castShadow = true;
    one.receiveShadow = true;
  });
  return {
    group,
    get beside() {
      return beside;
    },
    paint({ rain }) {
      isRaining = rain > getsWet;
      dress(isRaining);
    },
    live(elapsed, seconds, eye, canLeave) {
      const away = eye.distanceTo(place);
      const outing = walk.advance(elapsed, away < goesAway || isRaining, canLeave);
      const { metres, effort, isOut } = outing;
      stand(outing);
      if (away < comesNear && !isOut) near += elapsed;
      else if (away > goesAway) near = 0;
      const up = handUp(near);
      pose(up, seconds, (metres / stride) * Math.PI * 2, effort);
      const { yaw, pitch } = glanceAt(eye, {
        ...spot,
        x: place.x,
        y: place.y,
        z: place.z,
        turn: isOut ? facing : spot.turn,
      });
      const amount = 1 - Math.exp(-elapsed * 3.5);
      turned += (yaw - turned) * amount;
      // The head goes first, and the rest of the body follows a little
      const wanted = isOut && beside ? beside.turn : spot.turn + turned * 0.35;
      facing += turnTowards(facing, wanted) * (1 - Math.exp(-elapsed * 7));
      group.rotation.y = facing;
      head.rotation.y = turned * 0.65;
      head.rotation.x += (-pitch * 0.8 - head.rotation.x) * amount;
      head.rotation.z = up * 0.07;
      if (isOut === wasOut) return false;
      changeShadow(isOut);
      return true;
    },
  };
}
