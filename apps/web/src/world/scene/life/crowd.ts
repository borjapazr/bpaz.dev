import {
  BufferAttribute,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  type Group,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  type Vector3,
} from 'three';

import {
  type Doing,
  type Figure,
  figureAt,
  type Kind,
  kinds,
  type Thing,
  thingNames,
  things,
} from '../../domain/life/crowd.ts';
import { type Company, gathering, isThere } from '../../domain/life/gathering.ts';
import { surferAt, surferCount } from '../../domain/life/neighbours.ts';
import { body, drop, legsOf } from '../../domain/life/pose.ts';
import { createRoute } from '../../domain/life/route.ts';
import { paceIn } from '../../domain/life/stroll.ts';
import type { Lookout } from '../camera/lookout.ts';
import { type Extension, extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import { type Moving, shapeOf } from './moving.ts';
import type { Routes } from './routes.ts';
import { createShade } from './shade.ts';
import { createWake } from './water.ts';

/** From farther than this a person is one point, and nobody is drawn. */
const tooFar = 120;
/** And from here they would be a back that covers the whole screen: nobody stands before the camera. */
const tooNear = 1.5;

/** The parts of a body, in the order of the numbers that the shader knows. */
const parts = [
  'chest',
  'legs',
  'arm-left',
  'forearm-left',
  'arm-right',
  'forearm-right',
  'head',
  // Under their feet: it goes where they go, and does not bend
  'ground',
] as const;

/** What each one brings to the shader, one number after another. */
const row = [
  ['place', 4],
  ['build', 4],
  ['armLeft', 4],
  ['armRight', 4],
  ['steps', 4],
  ['topInk', 3],
  ['legsInk', 3],
  ['hairInk', 3],
] as const;
const stride = row.reduce((sum, [, size]) => sum + size, 0);

/** Bends each part round its joint, as `figure.ts` does with who is seen from near. */
const bending: Extension = {
  name: 'crowd',
  vertexHead: `attribute float part; attribute float dyed;
    attribute vec4 place; attribute vec4 build; attribute vec4 armLeft; attribute vec4 armRight;
    attribute vec4 steps; attribute vec3 topInk; attribute vec3 legsInk; attribute vec3 hairInk;
    vec3 turnX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
    vec3 turnY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }
    vec3 turnZ(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }
    /** With w = 1 it is a point, and with w = 0 where it looks. */
    vec3 bent(vec3 p, float w) {
      float side = part < 3.5 ? 1.0 : -1.0;
      if (part > 1.5 && part < 5.5) {
        vec4 arm = side > 0.0 ? armLeft : armRight;
        vec3 shoulder = vec3(side * ${body.shoulder.aside.toFixed(3)}, ${body.shoulder.up.toFixed(3)}, 0.0) * w;
        bool isFore = abs(part - 3.0) < 0.5 || abs(part - 5.0) < 0.5;
        if (isFore) {
          vec3 elbow = shoulder - vec3(0.0, ${body.upperArm.toFixed(3)}, 0.0) * w;
          p = elbow + turnX(turnZ(p - elbow, -side * arm.w), -arm.z);
        }
        p = shoulder + turnX(turnZ(p - shoulder, side * arm.x), -arm.y);
      } else if (part > 5.5) {
        vec3 neck = vec3(0.0, ${body.neck.toFixed(3)}, 0.0) * w;
        p = neck + turnY(turnX(p - neck, -build.w), build.z);
      }
      if (part < 0.5 || part > 1.5) {
        vec3 hip = vec3(0.0, ${body.hip.toFixed(3)}, 0.0) * w;
        p = hip + turnX(p - hip, build.y);
      }
      return p;
    }`,
  vertexBody: `{
    vec3 at = position;
    vec3 looks = normal;
    if (abs(part - 1.0) < 0.5) {
      bool isLeft = position.x > 0.0;
      float own = (1.0 - smoothstep(0.3, ${(body.hip + 0.04).toFixed(2)}, position.y)) * smoothstep(0.0, 0.014, abs(position.x));
      float hip = -(isLeft ? steps.x : steps.z) * own;
      float knee = (isLeft ? steps.y : steps.w) * (1.0 - smoothstep(0.16, 0.24, position.y));
      vec3 kneeAt = vec3(0.0, ${body.knee.toFixed(2)}, 0.0);
      vec3 hipAt = vec3(0.0, ${body.hip.toFixed(2)}, 0.0);
      at = hipAt + turnX(kneeAt + turnX(at - kneeAt, knee) - hipAt, hip);
      looks = turnX(turnX(looks, knee), hip);
    } else if (part < 6.5) {
      at = bent(at, 1.0);
      looks = bent(looks, 0.0);
    }
    transformed = turnY(at, place.w) * build.x + place.xyz;
    vNormal = normalize(normalMatrix * turnY(looks, place.w));
    // Pure red is what they wear, pure green what covers their legs, and what is bluer than skin, hair
    if (dyed > 0.5) {
      vec3 ink = color.rgb;
      if (ink.r > 0.12 && ink.g + ink.b < 0.06) vColor.rgb = topInk * ink.r * 2.0;
      else if (ink.g > 0.12 && ink.r + ink.b < 0.06) vColor.rgb = legsInk * ink.g * 2.0;
      else if (ink.b > ink.r * 0.55 + 0.02 && ink.g < ink.b * 0.8) {
        float skin = ink.r * 0.39;
        vColor.rgb = vec3(ink.r, ink.g, skin) + hairInk * (ink.b - skin) * 1.7;
      }
    }
  }`,
};

interface Person {
  readonly kind: Kind;
  readonly things: readonly Thing[];
  /** Where their numbers begin. */
  readonly first: number;
  readonly company: Company | 'way' | 'wave';
  readonly index: number;
  readonly phase: number;
  readonly size: number;
  doing: Doing;
  isHere: boolean;
}

interface Drawn {
  readonly mesh: Mesh<InstancedBufferGeometry>;
  readonly numbers: InstancedInterleavedBuffer;
  readonly who: readonly Person[];
  readonly thing?: Thing;
}

/** The three numbers of a point, or what is taken for granted when the file does not say it. */
const threeOf = (
  of: BufferAttribute | InterleavedBufferAttribute | undefined,
  index: number,
  otherwise: readonly [number, number, number],
) => (of ? ([of.getX(index), of.getY(index), of.getZ(index)] as const) : otherwise);

/** All the parts of something in one shape, each point with the number of the part that it goes with. */
function gather(
  file: Group,
  named: readonly (readonly [name: string, part: number | 'both'])[],
  isDyed: boolean,
): InstancedBufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const color: number[] = [];
  const part: number[] = [];
  const order: number[] = [];
  for (const [name, number] of named) {
    const { attributes, index: corners } = shapeOf(file, name);
    const first = part.length;
    const count = attributes['position']?.count ?? 0;
    for (let index = 0; index < count; index++) {
      const place = threeOf(attributes['position'], index, [0, 0, 0]);
      position.push(...place);
      normal.push(...threeOf(attributes['normal'], index, [0, 1, 0]));
      color.push(...threeOf(attributes['color'], index, [1, 1, 1]));
      part.push(number === 'both' ? (place[0] > 0 ? 3 : 5) : number);
    }
    for (let index = 0; index < (corners?.count ?? count); index++)
      order.push(first + (corners?.getX(index) ?? index));
  }
  const all = new InstancedBufferGeometry();
  all.setAttribute('position', new Float32BufferAttribute(position, 3));
  all.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  all.setAttribute('color', new Float32BufferAttribute(color, 3));
  all.setAttribute('part', new Float32BufferAttribute(part, 1));
  const dyed = new Float32Array(part.length).fill(isDyed ? 1 : 0);
  all.setAttribute('dyed', new BufferAttribute(dyed, 1));
  all.setIndex(order);
  return all;
}

const partOf = (thing: Thing): number | 'both' => {
  const takes = things[thing];
  return takes === 'both-forearms' ? 'both' : parts.indexOf(takes);
};

/** Who walks: what the routes do not say of them. */
const walkers: readonly (readonly [Kind, string, readonly Thing[]])[] = [
  ['lady', '#7c3a4a #3a3a44 #bdb8b0', ['basket']],
  ['old', '#5f7a3c #4a4238 #8a8078', ['straw-hat']],
  ['bearded', '#3f5f7f #4a4238 #2c1d14', []],
  ['woman', '#9a4a62 #33414a #5b3422', ['basket']],
  ['young', '#3a4a7a #2f3640 #2c1d14', ['rucksack']],
  ['sporty', '#c9a227 #2b2f3a #6b4526', ['rucksack']],
];
const walkerTall = 1.2;
/** Metres of two steps, for somebody of this size. */
const twoSteps = 1.05;

export interface CrowdOptions {
  readonly eye: () => Vector3;
  readonly isStill: boolean;
  /** Whether the band is on the stage. */
  readonly isPlaying: () => boolean;
  /** Whether any of something round is in the picture. */
  readonly isInPicture: Lookout['sees'];
}

/**
 * Everybody else: a hundred neighbours, students, pilgrims and musicians. There are seven models of them,
 * and each one is drawn once for all who share it, so they cost as much as a few houses. Who is far is
 * not drawn at all.
 */
export function createCrowd(
  file: Group,
  routes: Routes['people'],
  { eye, isStill, isPlaying, isInPicture }: CrowdOptions,
): Moving {
  const people: Person[] = [];
  const inks: string[] = [];
  const add = (one: Omit<Person, 'first' | 'phase' | 'isHere'>, colours: string) => {
    const index = people.length;
    inks.push(colours);
    people.push({ ...one, first: index * stride, phase: (index * 0.618) % 1, isHere: false });
  };
  for (const [index, one] of gathering.entries()) {
    const [company, kind, doing, , , , , size, colours, carried = []] = one;
    add({ kind, doing, size, company, index, things: carried }, colours);
  }
  for (const index of routes.keys()) {
    const [kind, colours, carried] = walkers[index % walkers.length] ?? [
      'young',
      '#888 #444 #222',
      [],
    ];
    add(
      {
        kind,
        doing: 'walks',
        size: walkerTall,
        company: 'way',
        index,
        things: [...carried, 'open-umbrella'],
      },
      colours,
    );
  }
  for (let index = 0; index < surferCount; index++) {
    const kind = (['young', 'sporty', 'bearded'] as const)[index % 3] ?? 'young';
    add(
      { kind, doing: 'surfs', size: 1.1, company: 'wave', index, things: ['board'] },
      '#16181d #16181d #5b3a22',
    );
  }

  const cache = new Float32Array(people.length * stride);
  const ink = new Color();
  for (const [index, { first }] of people.entries()) {
    for (const [number, code] of (inks[index] ?? '').split(' ').entries()) {
      ink.set(code).toArray(cache, first + 20 + number * 3);
    }
  }

  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [bending, streetLight]);
  const draw = (shape: InstancedBufferGeometry, who: readonly Person[], thing?: Thing): Drawn => {
    const numbers = new InstancedInterleavedBuffer(new Float32Array(who.length * stride), stride);
    numbers.setUsage(DynamicDrawUsage);
    let from = 0;
    for (const [name, size] of row) {
      shape.setAttribute(name, new InterleavedBufferAttribute(numbers, size, from));
      from += size;
    }
    const mesh = new Mesh(shape, skin);
    mesh.name = thing ? `crowd-${thing}` : 'crowd';
    // Each one is looked at on their own: with none in the picture there is no drawing
    mesh.frustumCulled = false;
    return { mesh, numbers, who, ...(thing ? { thing } : {}) };
  };
  const drawn: readonly Drawn[] = [
    ...kinds.map((kind) =>
      draw(
        gather(
          file,
          parts.slice(0, 7).map((part, number) => [`move_${kind}-${part}`, number] as const),
          true,
        ),
        people.filter((one) => one.kind === kind),
      ),
    ),
    ...thingNames
      .map((thing) => ({ thing, who: people.filter((one) => one.things.includes(thing)) }))
      .filter(({ who }) => who.length > 0)
      .map(({ thing, who }) =>
        draw(
          gather(file, [[`move_thing-${thing}`, partOf(thing)]], thing === 'open-umbrella'),
          who,
          thing,
        ),
      ),
  ];
  const shade = createShade(people.length, 0.5, 0.5);
  const stand = new Object3D();
  const [foam, clock] = [{ value: new Color('#e9f6f4') }, { value: 0 }];
  /** What each board opens in the water. The first one has a name: it is who a film follows. */
  const boards = Array.from({ length: surferCount }, () => {
    const board = new Object3D();
    const wake = createWake(2.8, foam, clock);
    // It opens at the nose of the board, and not before it
    wake.position.x -= 0.35;
    board.add(wake);
    return board;
  });
  if (boards[0]) boards[0].name = 'surfers';
  const ways = routes.map(({ speed, points }, index) => {
    const way = createRoute(points, true);
    return { way, speed, metres: way.length * ((index * 0.618 + 0.1) % 1) };
  });
  let [night, rain] = [0, 0];

  /** Somebody at a place, in a pose: twenty numbers. */
  function write(one: Person, at: readonly [number, number, number, number], figure: Figure): void {
    const { first, size } = one;
    const [leftHip, leftKnee, rightHip, rightKnee] = legsOf(figure);
    const swing = Math.sin(figure.stride) * 0.52 * figure.effort;
    const ahead = Math.cos(figure.stride) * 0.85 * figure.effort;
    cache.set(at, first);
    cache[first + 1] = at[1] + (figure.up - drop(figure)) * size;
    cache[first + 4] = size;
    cache[first + 5] = figure.lean;
    cache[first + 6] = figure.yaw;
    cache[first + 7] = figure.pitch;
    cache.set(figure.left, first + 8);
    cache.set(figure.right, first + 12);
    cache[first + 16] = swing + leftHip;
    cache[first + 17] = Math.max(0, ahead) + leftKnee;
    cache[first + 18] = -swing + rightHip;
    cache[first + 19] = Math.max(0, -ahead) + rightKnee;
  }

  /** Where each one is: at their place, on their way or on a wave. */
  function whereIs(one: Person, seconds: number): readonly [number, number, number, number] {
    if (one.company === 'way') {
      const { x, y, z, turn } = ways[one.index]?.way.at(ways[one.index]?.metres ?? 0) ?? {
        x: 0,
        y: 0,
        z: 0,
        turn: 0,
      };
      // The way says where the front of a car goes, and people look out of their side of it
      return [x, y + 0.02, z, turn + Math.PI / 2];
    }
    if (one.company === 'wave') {
      const { x, y, z, turn } = surferAt(one.index, seconds);
      return [x, y + 0.03, z, turn];
    }
    const [, , , x, y, z, turn] = gathering[one.index] ?? gathering[0] ?? [];
    return [x ?? 0, y ?? 0, z ?? 0, turn ?? 0];
  }

  function isOut(one: Person, playing: boolean): boolean {
    if (one.company === 'way') return true;
    if (one.company === 'wave') return rain < 0.8 && night < 0.6;
    return isThere(one.company, one.index, { night, rain, isPlaying: playing });
  }

  function show(seconds: number): void {
    clock.value = seconds;
    const from = eye();
    const playing = isPlaying();
    let spots = 0;
    for (const one of people) {
      const at = whereIs(one, seconds);
      const [x, y, z, turn] = at;
      const away = Math.hypot(from.x - x, from.y - y, from.z - z);
      one.isHere =
        isOut(one, playing) &&
        away < tooFar &&
        away > tooNear &&
        isInPicture(x, y + one.size / 2, z, one.size);
      const board = one.company === 'wave' ? boards[one.index] : undefined;
      if (board) {
        board.position.set(x, 0, z);
        board.rotation.y = turn;
        board.visible = one.isHere;
      }
      if (!one.isHere) continue;
      const isWalking = one.company === 'way';
      const time = isWalking ? ((ways[one.index]?.metres ?? 0) / twoSteps) * Math.PI * 2 : seconds;
      const figure = figureAt(one.doing, time, one.phase);
      const isCovered = isWalking && rain > 0.3;
      write(one, at, isCovered ? { ...figure, right: [0.02, 0.52, 1.05, 0.3] } : figure);
      if (one.company === 'wave' || one.company === 'inside') continue;
      stand.position.set(x, y + 0.02, z);
      stand.rotation.y = turn;
      stand.updateMatrix();
      shade.setMatrixAt(spots++, stand.matrix);
    }
    shade.count = spots;
    shade.instanceMatrix.needsUpdate = true;
    for (const { mesh, numbers, who, thing } of drawn) {
      let count = 0;
      for (const { first, isHere } of who) {
        if (!isHere || (thing === 'open-umbrella' && rain <= 0.3)) continue;
        numbers.array.set(cache.subarray(first, first + stride), count * stride);
        count++;
      }
      mesh.visible = count > 0;
      mesh.geometry.instanceCount = count;
      numbers.needsUpdate = true;
    }
  }
  show(0);

  return {
    objects: [...drawn.map(({ mesh }) => mesh), shade, ...boards],
    paint(mood) {
      ({ night, rain } = mood);
      foam.value.copy(mood.seaFoam);
      if (isStill) show(0);
    },
    move(elapsed, seconds) {
      if (isStill) return;
      for (const one of ways) one.metres += paceIn(rain, one.speed) * elapsed;
      show(seconds);
    },
    look() {
      show(0);
    },
  };
}
