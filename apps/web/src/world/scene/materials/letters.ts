import {
  BufferAttribute,
  BufferGeometry,
  type Group,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { pieces } from '../../domain/entrance/pieces.ts';
import type { HeightMap } from '../../domain/height-map.ts';
import { cornersOf, createStone, type Pose, type Stone } from '../../domain/life/stone.ts';
import { add, reachBox, rotate, turnAround, undo } from '../../domain/vector.ts';
import type { Toy } from '../life/toys.ts';
import type { Dust } from '../sky/dust.ts';
import type { Mood } from '../sky/moods.ts';
import type { Extension } from './extend-material.ts';

/** The eight stones, in the order in which the name is written. */
const places = pieces
  .filter(({ id }) => id === 'letters')
  .flatMap(({ at: [x, y, z], parts: [part] }) => {
    const [, , width = 0, , turn = 0] = part ?? [];
    return [
      { home: { at: { x, y, z }, turn: turnAround({ x: 0, y: 1, z: 0 }, turn) }, width, turn },
    ];
  });
const height = 4.9;
const thickness = 0.8;
/** A blow softer than this raises no dust, and one stone does not raise it all the time. */
const hardBlow = 2.4;
const betweenDust = 0.5;
/** The shadows of the whole map are drawn again: a few times a second is enough for a stone. */
const betweenShadows = 1 / 15;

const footLight = { value: 0 };

/** Lamps on the ground, at a height. What they give fades with the metres, and it is all lost at `up`. */
const lampsAt = (
  name: string,
  ground: number,
  up: number,
  power: number,
  fades: number,
): Extension => ({
  name,
  uniforms: { footLight },
  fragmentHead: 'uniform float footLight;',
  fragmentGlow: `{
    float low = clamp(1.0 - (mapPlace.y - ${ground.toFixed(1)}) / ${up.toFixed(1)}, 0.0, 1.0);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.6, 0.24) * footLight
      * ${power.toFixed(2)} * pow(low, ${fades.toFixed(1)});
  }`,
});

/** The name, at night. */
export const litFromBelow = lampsAt('lit from below', 8.8, 5.6, 1, 1.7);
/** The cathedral and the palaces of its square: softer, and up to the crosses. */
export const floodlit = lampsAt('floodlit', 4.0, 17.0, 0.78, 1.1);

export function lightLetters({ nightLights }: Mood): void {
  footLight.value = nightLights;
}

interface Loose {
  readonly stone: Stone;
  readonly mesh: Mesh;
  /** From where it was drawn to the foot of the stone. */
  readonly toFoot: Matrix4;
  sinceDust: number;
}

const matrixOf = ({ at, turn }: Pose, to: Matrix4) =>
  to.compose(
    new Vector3(at.x, at.y, at.z),
    new Quaternion(turn.x, turn.y, turn.z, turn.w),
    new Vector3(1, 1, 1),
  );

/** Which of the eight stones a point belongs to: they are in a line, with air between them. */
function ownerOf(x: number, z: number): number {
  let owner = 0;
  let closest = Infinity;
  for (const [index, { home, width, turn }] of places.entries()) {
    const along = (x - home.at.x) * Math.cos(turn) - (z - home.at.z) * Math.sin(turn);
    const outside = Math.abs(along) - width / 2;
    if (outside < closest) {
      closest = outside;
      owner = index;
    }
  }
  return owner;
}

/**
 * The stones travel as one piece, because a map is drawn sooner with few pieces, and almost nobody
 * pushes them. The first push takes them apart: they share their points, and each one has its own
 * triangles.
 */
function takeApart(layer: Group, ground: HeightMap): readonly Loose[] {
  const whole = layer.children.find(
    (child): child is Mesh => child instanceof Mesh && !('isInstancedMesh' in child),
  );
  if (!whole) return [];
  const { geometry } = whole;
  const position = geometry.getAttribute('position');
  const order = geometry.index;
  const count = order?.count ?? position.count;
  const triangles = places.map((): number[] => []);
  const points = places.map((): Point3[] => []);
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let first = 0; first + 2 < count; first += 3) {
    const corners = [first, first + 1, first + 2].map((corner) => order?.getX(corner) ?? corner);
    for (const [index, point] of [a, b, c].entries()) {
      point.fromBufferAttribute(position, corners[index] ?? 0).applyMatrix4(whole.matrixWorld);
    }
    const owner = ownerOf((a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3);
    triangles[owner]?.push(...corners);
    const { home } = places[owner] ?? {};
    if (!home) continue;
    for (const point of [a, b, c]) {
      const own = rotate(undo(home.turn), add(point, home.at, -1));
      // What is under the ground holds it, and is not a corner to fall on
      points[owner]?.push({ ...own, y: Math.max(-0.02, own.y) });
    }
  }
  layer.remove(whole);
  return places.map(({ home, width }, index) => {
    const own = new BufferGeometry();
    for (const [name, attribute] of Object.entries(geometry.attributes)) {
      own.setAttribute(name, attribute);
    }
    own.setIndex(new BufferAttribute(new Uint32Array(triangles[index] ?? []), 1));
    const mesh = new Mesh(own, whole.material);
    mesh.castShadow = whole.castShadow;
    mesh.receiveShadow = whole.receiveShadow;
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(whole.matrixWorld);
    layer.add(mesh);
    const stone = createStone(
      { width, height, corners: cornersOf(points[index] ?? []) },
      home,
      (x, z) => ground.smoothAt(x, z),
    );
    return {
      stone,
      mesh,
      toFoot: matrixOf(home, new Matrix4()).invert().multiply(whole.matrixWorld),
      sinceDust: betweenDust,
    };
  });
}

/** Gets to the end of a movement at once. */
function hurry(stone: Stone, movement: 'falling' | 'rising'): void {
  for (let step = 0; step < 600 && stone.state === movement && stone.isMoving; step++) {
    stone.move(1 / 60);
  }
}

export interface Letters {
  readonly toys: readonly Toy[];
  /** What has to be drawn again after so many seconds: the picture, and the shadows with it. */
  move(elapsed: number): { readonly picture: boolean; readonly shadows: boolean };
}

interface Options {
  readonly layer: Group;
  readonly ground: HeightMap;
  readonly dust: Dust;
  /** For who asks for less movement a stone is up or down, and nobody sees it fall. */
  readonly calm: boolean;
  /** One has been pushed. With true, it was the last one on its feet. */
  readonly onPush: (areAllDown: boolean) => void;
  /** One has hit the ground, and how hard: 1 is with all its weight. */
  readonly onBlow: (at: Point3, strength: number) => void;
}

/** The name on the hill. Each stone weighs twelve tons and falls with one finger. */
export function createLetters({ layer, ground, dust, calm, onPush, onBlow }: Options): Letters {
  let loose: readonly Loose[] | null = null;
  let sinceShadows = 0;
  let owesShadows = false;
  const poseOf = (index: number) => loose?.[index]?.stone.pose ?? places[index]?.home;

  function push(index: number, at: Point3, way: Point3): void {
    // Still coming down from the sky
    if (layer.position.y !== 0) return;
    loose ??= takeApart(layer, ground);
    const pushed = loose[index]?.stone;
    if (!pushed?.push(at, way)) return;
    if (calm) hurry(pushed, 'falling');
    for (const [other, { stone }] of loose.entries()) {
      const apart = Math.abs((places[other]?.home.at.x ?? 0) - (places[index]?.home.at.x ?? 0));
      if (other !== index && !calm) stone.tremble(0.3 / (1 + apart * 0.16));
    }
    onPush(loose.every(({ stone }) => stone.state === 'falling'));
  }

  /** It raises dust from under all of it: its foot, its head and its sides. */
  function land(index: number, { pose, state }: Stone, strength: number): void {
    onBlow(pose.at, strength);
    const half = (places[index]?.width ?? 0) / 2;
    const isUp = state === 'standing';
    for (const [x, y] of isUp
      ? [
          [-half, 0],
          [half, 0],
        ]
      : [
          [-half, 1],
          [half, 1],
          [0, height],
        ]) {
      const point = add(pose.at, rotate(pose.turn, { x: x ?? 0, y: y ?? 0, z: 0 }));
      dust.raise({ ...point, y: ground.smoothAt(point.x, point.z) }, strength);
    }
  }

  return {
    toys: places.map(({ width }, index) => ({
      find(eye, way) {
        const pose = poseOf(index);
        if (!pose) return null;
        const back = undo(pose.turn);
        return reachBox(rotate(back, add(eye, pose.at, -1)), rotate(back, way), {
          from: { x: -width / 2, y: 0, z: -thickness },
          to: { x: width / 2, y: height, z: thickness },
        });
      },
      touch(at, way) {
        push(index, at, way);
      },
    })),
    move(elapsed) {
      let moving = false;
      for (const [index, letter] of (loose ?? []).entries()) {
        const { stone, mesh, toFoot } = letter;
        const wasMoving = stone.isMoving;
        const { state } = stone;
        const blow = stone.move(elapsed);
        letter.sinceDust += elapsed;
        if (calm) hurry(stone, 'rising');
        else if (blow > hardBlow && letter.sinceDust > betweenDust) {
          letter.sinceDust = 0;
          land(index, stone, Math.min(1.3, blow * 0.28));
        } else if (state === 'rising' && stone.state === 'standing') land(index, stone, 0.6);
        if (!wasMoving && !stone.isMoving && state === stone.state) continue;
        moving = true;
        matrixOf(stone.pose, mesh.matrix).multiply(toFoot);
        mesh.matrixWorldNeedsUpdate = true;
      }
      sinceShadows += elapsed;
      owesShadows ||= moving;
      // The last ones, when everything is still again, are the ones that stay
      const shadows = owesShadows && (!moving || sinceShadows > betweenShadows);
      if (shadows) {
        sinceShadows = 0;
        owesShadows = moving;
      }
      return { picture: moving || shadows, shadows };
    },
  };
}
