import {
  type BufferGeometry,
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
  type Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import type { Point3 } from '../../domain/camera.ts';
import { createMatch, goalMouth, type Moment, teamSize } from '../../domain/life/match.ts';
import {
  type Fan,
  fansOf,
  nearnessTo,
  pitch,
  type Stadium,
  stadiums,
  waveAt,
} from '../../domain/life/stadiums.ts';
import { type Lookout, staysWithin } from '../camera/lookout.ts';
import { type Extension, extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import type { Moving } from './moving.ts';
import { createShade } from './shade.ts';

/** The joints of a player, and what each piece of them wears, as the shader counts them. */
const joints = { trunk: 0, thigh: 1, shin: 2, arm: 3, head: 4 } as const;
const wears = { shirt: 0, shorts: 1, skin: 2, hair: 3, boots: 4 } as const;
/** In metres of the pitch: people as tall as half a metre. */
const tall = {
  hip: 0.2,
  knee: 0.1,
  shoulder: 0.315,
  neck: 0.335,
  aside: 0.026,
  arm: 0.062,
} as const;

/** One piece of a body, in its place, that knows which joint moves it and what it wears. */
function piece(
  shape: BufferGeometry,
  [x, y, z]: readonly [number, number, number],
  joint: number,
  wear: number,
): BufferGeometry {
  const one = shape.index ? shape.toNonIndexed() : shape;
  one.translate(x, y, z).deleteAttribute('uv');
  const count = one.getAttribute('position').count;
  const parts = Array.from({ length: count }, () => [joint, wear, Math.sign(x)]).flat();
  return one.setAttribute('part', new Float32BufferAttribute(parts, 3));
}

const rod = (top: number, bottom: number, long: number, sides = 6) =>
  new CylinderGeometry(top, bottom, long, sides);

function playerShape(): BufferGeometry {
  const pieces = [
    piece(rod(0.054, 0.042, 0.125, 9).scale(1, 1, 0.64), [0, 0.264, 0], joints.trunk, wears.shirt),
    piece(rod(0.043, 0.047, 0.05, 9).scale(1, 1, 0.74), [0, 0.193, 0], joints.trunk, wears.shorts),
    piece(new SphereGeometry(0.044, 9, 7), [0, 0.386, 0], joints.head, wears.skin),
    piece(
      new SphereGeometry(0.048, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.56).rotateX(-0.42),
      [0, 0.391, 0],
      joints.head,
      wears.hair,
    ),
    ...[-1, 1].flatMap((side) => [
      piece(rod(0.029, 0.028, 0.055), [side * tall.aside, 0.17, 0], joints.thigh, wears.shorts),
      piece(rod(0.02, 0.017, 0.055), [side * tall.aside, 0.122, 0], joints.thigh, wears.skin),
      piece(rod(0.019, 0.014, 0.09), [side * tall.aside, 0.058, 0], joints.shin, wears.shirt),
      piece(
        rod(0.017, 0.02, 0.02).scale(1, 1, 1.9),
        [side * tall.aside, 0.01, 0.012],
        joints.shin,
        wears.boots,
      ),
      piece(rod(0.02, 0.018, 0.055), [side * tall.arm, 0.292, 0], joints.arm, wears.shirt),
      piece(rod(0.014, 0.011, 0.085), [side * tall.arm, 0.225, 0], joints.arm, wears.skin),
    ]),
  ];
  return mergeGeometries(pieces);
}

/** Who watches is seen by hundreds, and as big as a nail: a jacket, a head and two arms that go up. */
function fanShape(): BufferGeometry {
  return mergeGeometries([
    piece(rod(0.05, 0.058, 0.13, 5).scale(1, 1, 0.72), [0, 0.075, 0], joints.trunk, wears.shirt),
    piece(new IcosahedronGeometry(0.047), [0, 0.186, 0], joints.head, wears.skin),
    ...[-1, 1].map((side) =>
      piece(rod(0.016, 0.014, 0.12, 3), [side * tall.arm, 0.075, 0.01], joints.arm, wears.shirt),
    ),
  ]);
}

const turning = `
  vec3 turnX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
  vec3 turnY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }
  vec3 turnZ(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }`;

const up = (metres: number) => `vec3(0.0, ${metres.toFixed(3)}, 0.0)`;

/** Runs, jumps with their arms up, or is thrown to one side. The stripes of the shirt are drawn on the cloth. */
const playing: Extension = {
  name: 'footballer',
  shared: 'varying vec3 stripeInk; varying float across;',
  vertexHead: `attribute vec3 part; attribute vec4 place; attribute vec4 moves;
    attribute vec3 shirt; attribute vec3 stripe; attribute vec3 shorts; attribute vec2 own; ${turning}
    /** With w = 1 it is a point, and with w = 0 where it looks. */
    vec3 bent(vec3 p, float w) {
      float side = part.z;
      float swing = sin(moves.x) * 0.95 * moves.y * side;
      if (part.x > 0.5 && part.x < 2.5) {
        float ahead = max(0.0, cos(moves.x) * side) * 1.35 * moves.y + 0.12 * moves.y;
        if (part.x > 1.5) p = turnX(p - ${up(tall.knee)} * w, ahead) + ${up(tall.knee)} * w;
        p = turnX(p - ${up(tall.hip)} * w, -swing) + ${up(tall.hip)} * w;
      } else if (part.x > 2.5 && part.x < 3.5) {
        vec3 shoulder = vec3(side * ${tall.arm.toFixed(3)}, ${tall.shoulder.toFixed(3)}, 0.0) * w;
        p = turnX(p - shoulder, mix(swing * 0.9 - 0.25 * moves.y, -2.75, max(moves.z, abs(moves.w))));
        p = turnZ(p, side * mix(0.14, 0.5, moves.z)) + shoulder;
      }
      p = turnX(p, 0.2 * moves.y);
      return turnY(turnZ(p, moves.w * 1.3), place.w);
    }`,
  vertexBody: `{
    transformed = bent(position, 1.0) + place.xyz;
    vNormal = normalize(normalMatrix * bent(normal, 0.0));
    vec3 skin = mix(vec3(0.72, 0.42, 0.27), vec3(0.19, 0.08, 0.045), step(0.72, own.x) * own.y);
    vec3 hair = mix(vec3(0.02, 0.012, 0.01), vec3(0.24, 0.12, 0.04), step(0.6, own.y) * own.x);
    vColor.rgb = part.y < 0.5 ? shirt : part.y < 1.5 ? shorts : part.y < 2.5 ? skin : part.y < 3.5 ? hair : vec3(0.02);
    stripeInk = stripe;
    across = part.y < 0.5 && part.x < 0.5 && stripe.r >= 0.0 ? position.x * 27.0 + 0.25 : -9.0;
  }`,
  fragmentBody: 'if (across > -8.0 && fract(across) > 0.5) diffuseColor.rgb = stripeInk;',
};

/** Sits, claps more or less, goes up with the wave, and with a goal nobody stays down. */
const watching: Extension = {
  name: 'fan',
  vertexHead: `attribute vec3 part; attribute vec4 place; attribute vec3 shirt; attribute float own;
    uniform float seconds; uniform float noise; uniform float wave; ${turning}`,
  vertexBody: `{
    float side = part.z;
    float away = wave < -90.0 ? 9.0 : abs(mod(atan(place.z * 1.5, place.x) - wave + 9.42478, 6.28319) - 3.14159);
    float stands = exp(-away * away * 9.0);
    // The louder it is, the more of them are on their feet
    float jumps = smoothstep(0.62, 0.95, noise + (own - 0.5) * 0.3);
    float hop = abs(sin(seconds * (5.0 + own * 2.0) + own * 40.0));
    float lifted = max(stands, jumps);
    vec3 at = position;
    vec3 looks = normal;
    if (part.x > 2.5 && part.x < 3.5) {
      vec3 shoulder = vec3(side * ${tall.arm.toFixed(3)}, 0.13, 0.0);
      float raised = mix(-0.75 - sin(seconds * 2.0 + own * 30.0) * 0.14, -2.7 + hop * 0.35, lifted);
      at = turnX(at - shoulder, raised) + shoulder;
      looks = turnX(looks, raised);
    }
    float sways = sin(seconds * (0.7 + own * 0.6) + own * 50.0) * 0.07 * (1.0 - lifted);
    at.y += lifted * 0.075 + jumps * hop * 0.05;
    transformed = turnY(turnZ(at, sways), place.w) + place.xyz;
    vNormal = normalize(normalMatrix * turnY(looks, place.w));
    // Who sits does not show the hair apart: the top and the back of the head are of its colour
    vec3 skin = mix(vec3(0.72, 0.42, 0.27), vec3(0.3, 0.14, 0.08), step(0.86, own));
    vec3 hair = mix(vec3(0.025, 0.014, 0.01), vec3(0.42, 0.33, 0.26), step(0.55, fract(own * 13.0)));
    vColor.rgb = part.y < 0.5 ? shirt : (normal.y > 0.35 || normal.z < -0.3 ? hair : skin);
  }`,
};

/** A shape that is drawn once for each of many, with some numbers of each one. */
function repeat(
  shape: BufferGeometry,
  many: number,
  numbers: Readonly<Record<string, readonly [values: Float32Array, size: number]>>,
): InstancedBufferGeometry {
  const all = new InstancedBufferGeometry();
  for (const [name, attribute] of Object.entries(shape.attributes))
    all.setAttribute(name, attribute);
  for (const [name, [values, size]] of Object.entries(numbers)) {
    all.setAttribute(name, new InstancedBufferAttribute(values, size));
  }
  // What a material with paint on its points asks for. The shader writes over it
  all.setAttribute('color', shape.getAttribute('position'));
  all.instanceCount = many;
  return all;
}

const cloth = () => new MeshLambertMaterial({ vertexColors: true });

/** Two posts and a bar, for the pitch that was built without them. */
function goals(): Mesh {
  const { wide, high } = goalMouth;
  const bar = 0.014;
  const one = [
    rod(bar, bar, high, 5).translate(0, high / 2, -wide),
    rod(bar, bar, high, 5).translate(0, high / 2, wide),
    rod(bar, bar, wide * 2, 5)
      .rotateX(Math.PI / 2)
      .translate(0, high, 0),
  ];
  const both = [-1, 1].flatMap((side) =>
    one.map((shape) => shape.clone().translate(side * pitch.long * 0.985, 0, 0)),
  );
  return new Mesh(mergeGeometries(both), new MeshLambertMaterial({ color: '#f2f3f0' }));
}

function paintTeams({ kits }: Stadium) {
  const many = teamSize * 2;
  const [shirt, stripe, shorts] = [0, 1, 2].map(() => new Float32Array(many * 3));
  const own = new Float32Array(many * 2);
  const ink = new Color();
  for (let index = 0; index < many; index++) {
    const kit = kits[index < teamSize ? 0 : 1];
    // Who is in the goal wears something else, so that nobody passes the ball to them
    const isKeeper = index % teamSize === teamSize - 1;
    ink.set(isKeeper ? (index < teamSize ? '#e3b63a' : '#3d9d63') : kit.shirt);
    if (shirt) ink.toArray(shirt, index * 3);
    if (stripe) {
      if (kit.stripes && !isKeeper) ink.set(kit.stripes).toArray(stripe, index * 3);
      else stripe[index * 3] = -1;
    }
    if (shorts) ink.set(isKeeper ? '#2a2f3a' : kit.shorts).toArray(shorts, index * 3);
    own.set([(index * 0.618) % 1, (index * 0.347 + 0.2) % 1], index * 2);
  }
  return { shirt, stripe, shorts, own };
}

function seatFans(fans: readonly Fan[]) {
  const [place, shirt, own] = [
    new Float32Array(fans.length * 4),
    new Float32Array(fans.length * 3),
    new Float32Array(fans.length),
  ];
  const ink = new Color();
  for (const [index, fan] of fans.entries()) {
    place.set([fan.x, fan.y, fan.z, fan.turn], index * 4);
    ink
      .set(fan.scarf)
      .multiplyScalar(0.72 + fan.own * 0.4)
      .toArray(shirt, index * 3);
    own[index] = fan.own;
  }
  return { place, shirt, own };
}

/** One stadium with its match: who plays, who watches and the ball. */
function createGame(stadium: Stadium, seed: number) {
  const match = createMatch(pitch, seed);
  const many = teamSize * 2;
  const field = new Object3D();
  field.name = stadium.name;
  field.position.set(stadium.at.x, stadium.at.y, stadium.at.z);
  field.rotation.y = stadium.turn;
  field.scale.setScalar(stadium.size);

  const kit = paintTeams(stadium);
  const [places, moves] = [new Float32Array(many * 4), new Float32Array(many * 4)];
  const shape = repeat(playerShape(), many, {
    place: [places, 4],
    moves: [moves, 4],
    shirt: [kit.shirt ?? new Float32Array(many * 3), 3],
    stripe: [kit.stripe ?? new Float32Array(many * 3), 3],
    shorts: [kit.shorts ?? new Float32Array(many * 3), 3],
    own: [kit.own, 2],
  });
  const changing = ['place', 'moves'].map((name) => shape.getAttribute(name));
  const players = new Mesh(shape, cloth());
  extendMaterial(players.material, [playing, streetLight]);

  const seats = seatFans(fansOf(stadium));
  const uniforms = { seconds: { value: 0 }, noise: { value: 0 }, wave: { value: -99 } };
  const fans = new Mesh(
    repeat(fanShape(), seats.own.length, {
      place: [seats.place, 4],
      shirt: [seats.shirt, 3],
      own: [seats.own, 1],
    }),
    cloth(),
  );
  extendMaterial(fans.material, [{ ...watching, uniforms }, streetLight]);

  const ball = new Mesh(new IcosahedronGeometry(0.036, 1), new MeshLambertMaterial());
  const shade = createShade(many + 1, 0.24, 0.16);
  staysWithin(players, { x: 0, y: 0.3, z: 0 }, 3.4);
  staysWithin(fans, { x: 0, y: 0.8, z: 0 }, 5.6);
  for (const one of [players, fans]) one.receiveShadow = true;
  field.add(players, fans, ball, shade);
  if (!stadium.hasGoals) field.add(goals());

  const spot = new Matrix4();
  function show(seconds: number): void {
    for (const [index, one] of match.players.entries()) {
      const hops = Math.abs(Math.sin(seconds * 8 + index)) * 0.08 * one.cheers;
      const bobs = Math.abs(Math.sin(one.step)) * 0.014 * one.pace;
      const flies = Math.sin(Math.min(1, Math.abs(one.dives)) * Math.PI) * 0.09;
      places.set([one.x, hops + bobs + flies, one.z, one.turn], index * 4);
      moves.set([one.step, one.pace, one.cheers, -one.dives * Math.sin(one.turn)], index * 4);
      shade.setMatrixAt(index, spot.makeTranslation(one.x, 0, one.z));
    }
    const { x, z, up: high } = match.ball;
    shade.setMatrixAt(many, spot.makeScale(0.4, 1, 0.5).setPosition(x, 0, z));
    ball.position.set(x, 0.036 + high, z);
    ball.rotation.set(z * 9, 0, -x * 9);
    for (const one of changing) one.needsUpdate = true;
    shade.instanceMatrix.needsUpdate = true;
    uniforms.seconds.value = seconds;
    uniforms.noise.value = match.noise;
    uniforms.wave.value = waveAt(seconds + seed * 17) ?? -99;
  }
  for (const one of changing) {
    if (one instanceof InstancedBufferAttribute) one.setUsage(DynamicDrawUsage);
  }
  // Nobody arrives at the first whistle: they have been playing for a while
  for (let since = 0; since < 9; since++) match.play(1);
  show(0);
  return { stadium, field, match, show };
}

interface Options {
  readonly eye: () => Vector3;
  readonly isStill: boolean;
  readonly isInPicture: Lookout['sees'];
  /** What is heard of a match, by whoever is near. */
  readonly onSound: (what: Moment, at: Point3, strength: number) => void;
}

export interface Football extends Moving {
  /** How loud the people of the nearest stadium are, from 0 to 1. */
  readonly noise: number;
}

/** How strong each thing is heard next to it. */
const strength: Readonly<Record<Moment, number>> = { kick: 0.3, whistle: 0.5, goal: 1, miss: 0.75 };

/** There is a match in Riazor and another one in Balaídos, and each one goes its own way. */
export function createFootball({ eye, isStill, isInPicture, onSound }: Options): Football {
  const games = stadiums.map((stadium, index) => createGame(stadium, 11 + index * 8));
  let noise = 0;
  return {
    objects: games.map(({ field }) => field),
    get noise() {
      return noise;
    },
    paint({ rain }) {
      // Under a storm it is called off, and everybody goes home
      for (const { field } of games) field.visible = rain < 0.8;
    },
    move(elapsed, seconds) {
      if (isStill) return;
      const from = eye();
      noise = 0;
      for (const { stadium, field, match, show } of games) {
        const near = nearnessTo(stadium, from);
        if (near === 0 || !field.visible) continue;
        noise = Math.max(noise, match.noise * Math.min(1, near * 3));
        for (const heard of match.play(elapsed)) {
          onSound(heard, stadium.at, strength[heard] * Math.min(1, near * 1.6));
        }
        const { x, y, z } = stadium.at;
        if (isInPicture(x, y, z, 6 * stadium.size)) show(seconds);
      }
    },
  };
}
