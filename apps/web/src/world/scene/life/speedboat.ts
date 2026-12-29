import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NormalBlending,
  ShaderMaterial,
  SphereGeometry,
} from 'three';

import { createRace, landsBetween, type Race, raceAmong } from '../../domain/life/speedboat.ts';
import { roundToy } from '../toys.ts';
import { shapeOf } from './moving.ts';
import type { Wink, WinkOptions } from './wink.ts';

const drops = 520;
/** One of each so many is not a drop, but the mist that all of them leave in the air. */
const mist = 7;
/** How many places of its way the sea remembers, and for how long. */
const trail = { spots: 96, every: 0.07 } as const;

/** Water thrown to both sides and behind, as it goes. Each drop is as long as it is fast. */
function createSpray(foam: { value: Color }) {
  const [corners, own, kinds, order]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (let index = 0; index < drops; index++) {
    const first = index * 4;
    for (const [side, tail] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ] as const) {
      corners.push(side, tail, 0);
      own.push(index / drops, (index * 0.618) % 1, (index * 0.377) % 1, index % 3);
      kinds.push(index % mist === 0 ? 1 : 0);
    }
    order.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const shape = new BufferGeometry();
  shape.setIndex(order);
  shape.setAttribute('position', new Float32BufferAttribute(corners, 3));
  shape.setAttribute('own', new Float32BufferAttribute(own, 4));
  shape.setAttribute('isMist', new Float32BufferAttribute(kinds, 1));
  const uniforms = { time: { value: 0 }, power: { value: 0 }, foam };
  const mesh = new Mesh(
    shape,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: NormalBlending,
      vertexShader: `attribute vec4 own; attribute float isMist; uniform float time; uniform float power;
        varying vec2 inside; varying float life;
        vec3 flying(float age) {
          float strong = 0.55 + own.z * 0.75;
          // One of each three is the tail that the engines throw up; the others open to the sides
          float isTail = step(1.5, own.w);
          float side = own.w < 0.5 ? 1.0 : -1.0;
          vec3 from = mix(vec3(0.5 - own.y * 1.9, 0.1, side * 0.42), vec3(-2.1, 0.1, (own.y - 0.5) * 0.6), isTail);
          vec3 way = mix(
            vec3(-6.5, 2.7 * strong, side * 3.6 * strong),
            vec3(-7.0, 4.4 * strong, (own.y - 0.5) * 2.2),
            isTail);
          return from + way * age * (0.45 + 0.55 * power) - vec3(0.0, 4.9 * age * age, 0.0);
        }
        void main() {
          float lasts = (0.5 + own.z * 0.45) * (1.0 + isMist * 0.5);
          float part = fract(time / lasts + own.x);
          float age = part * lasts * (1.0 - isMist * 0.35);
          vec3 now = flying(age);
          vec4 head = modelViewMatrix * vec4(now, 1.0);
          vec4 tail = modelViewMatrix * vec4(flying(max(0.0, age - 0.03)), 1.0);
          vec2 along = normalize(head.xy - tail.xy + vec2(1e-5));
          float thick = mix(0.009 + own.z * 0.02, 0.16 + part * 0.4, isMist);
          vec4 seen = mix(head, tail, position.y);
          // As wide as it is, and a bit longer than its way: round at both ends
          seen.xy += (vec2(-along.y, along.x) * position.x + along * (0.5 - position.y) * 2.0) * thick;
          life = power * (1.0 - part) * step(-0.05, now.y) * mix(0.95, 0.17 * smoothstep(0.0, 0.15, part), isMist);
          inside = vec2(position.x, position.y * 2.0 - 1.0);
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: `uniform vec3 foam; varying vec2 inside; varying float life; void main() {
          gl_FragColor = vec4(foam, life * (1.0 - smoothstep(0.15, 1.0, length(inside))));
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return { mesh, uniforms };
}

/** The white road that it leaves on the sea, which opens and goes out. */
function createTrail(foam: { value: Color }) {
  const places = new BufferAttribute(new Float32Array(trail.spots * 2 * 3), 3);
  const looks = new BufferAttribute(new Float32Array(trail.spots * 2 * 3), 3);
  for (const one of [places, looks]) one.setUsage(DynamicDrawUsage);
  const order: number[] = [];
  for (let spot = 0; spot < trail.spots - 1; spot++) {
    const first = spot * 2;
    order.push(first, first + 1, first + 2, first + 1, first + 3, first + 2);
  }
  const shape = new BufferGeometry();
  shape.setIndex(order);
  shape.setAttribute('position', places);
  shape.setAttribute('look', looks);
  const seconds = { value: 0 };
  const mesh = new Mesh(
    shape,
    new ShaderMaterial({
      uniforms: { foam, seconds },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      vertexShader: `attribute vec3 look; varying vec3 at; void main() {
        at = look;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
      fragmentShader: `uniform vec3 foam; uniform float seconds; varying vec3 at;
        float grain(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float spray(vec2 p) {
          vec2 cell = floor(p); vec2 inside = fract(p); inside *= inside * (3.0 - 2.0 * inside);
          return mix(mix(grain(cell), grain(cell + vec2(1.0, 0.0)), inside.x),
            mix(grain(cell + vec2(0.0, 1.0)), grain(cell + vec2(1.0, 1.0)), inside.x), inside.y);
        }
        void main() {
          float age = at.y; float side = abs(at.x);
          float broken = spray(vec2(at.x * 4.0, at.z * 1.7)) * 0.6 + spray(vec2(at.x * 11.0, at.z * 5.0)) * 0.4;
          // The two waves that open, and what the engines have beaten between them
          float edges = (1.0 - smoothstep(0.0, 0.34, abs(side - 0.7 + broken * 0.12))) * smoothstep(0.3, 0.62, broken + 0.2);
          float middle = (1.0 - smoothstep(0.1, 0.85, side)) * smoothstep(0.22 + age * 0.55, 0.62 + age * 0.4, broken + 0.12);
          gl_FragColor = vec4(foam, min(1.0, edges * 0.6 + middle * 0.95) * pow(1.0 - age, 1.3) * 0.92);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return {
    mesh,
    /** Its last places, at a moment of the race. Nothing is remembered: its way is always the same. */
    draw(race: Race, since: number): void {
      seconds.value = since;
      const newest = Math.floor(since / trail.every);
      for (let spot = 0; spot < trail.spots; spot++) {
        // The first one is under the boat, and the others stay where they were left
        const then = spot === 0 ? since : (newest - spot + 1) * trail.every;
        const age = Math.min(1, (since - then) / (trail.every * (trail.spots - 2)));
        const { x, z, turn, throttle, wet } = race.at(Math.max(0, Math.min(race.takes, then)));
        const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
        const wide = (0.4 + age * 2.3) * (then < 0 ? 0 : wet * Math.sqrt(throttle));
        for (const [index, side] of [-1, 1].entries()) {
          places.setXYZ(
            spot * 2 + index,
            x - cos * 1.2 + sin * wide * side,
            0.045,
            z + sin * 1.2 + cos * wide * side,
          );
          looks.setXYZ(spot * 2 + index, side, Math.max(age, 1 - throttle), then * 9);
        }
      }
      places.needsUpdate = true;
      looks.needsUpdate = true;
    },
  };
}

/** "Sen présa" means that there is no hurry. Whoever painted that name had a sense of humour. */
export function createSpeedboat(
  file: Group,
  { isStill, onTouch, onScene, onSound, boatsIn }: WinkOptions,
): Wink {
  const boat = new Group();
  boat.name = 'speedboat';
  boat.rotation.order = 'YXZ';
  const own = new Mesh(
    shapeOf(file, 'move_speedboat'),
    new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }),
  );
  boat.add(own);
  const light = new Mesh(new SphereGeometry(0.045, 8, 6), new MeshBasicMaterial());
  light.position.set(-1.62, 1.2, -0.2);
  boat.add(light);
  const foam = { value: new Color('#eef8f6') };
  const spray = createSpray(foam);
  const road = createTrail(foam);
  // The spray leans with the boat, but it does not jump with it
  const water = new Group();
  water.add(spray.mesh);
  /** At which pace it goes this time. */
  let race = createRace(16);
  let since = Infinity;
  let isWaiting = false;
  let sounded = 0;
  let trips = 0;

  function show(seconds: number): void {
    const isRacing = since <= race.takes;
    const now = race.at(isRacing ? since : 0);
    const idle = isRacing || isWaiting ? Math.sin(seconds * 38) * 0.006 : 0;
    boat.position.set(
      now.x,
      now.y + (1 - now.throttle) * Math.sin(seconds * 1.2) * 0.025 + idle,
      now.z,
    );
    boat.rotation.set(
      now.roll + (1 - now.throttle) * Math.sin(seconds * 0.9) * 0.03,
      now.turn,
      now.pitch,
    );
    water.position.set(now.x, 0, now.z);
    water.rotation.y = now.turn;
    spray.mesh.visible = isRacing && now.throttle * now.wet > 0.08;
    spray.uniforms.power.value = now.throttle * now.wet;
    spray.uniforms.time.value = seconds;
    road.mesh.visible = isRacing && since > 1;
    if (road.mesh.visible) road.draw(race, since);
  }
  show(0);
  return {
    objects: [boat, water, road.mesh],
    toys: [
      roundToy(
        () => ({ x: boat.position.x, y: boat.position.y + 0.5, z: boat.position.z }),
        1.5,
        () => {
          onTouch(since <= race.takes || isWaiting ? 1 : trips % 2);
          if (isStill || isWaiting || since <= race.takes) return;
          isWaiting = true;
          trips++;
        },
      ),
    ],
    paint({ night, seaFoam }) {
      foam.value.copy(seaFoam);
      light.material.color.set('#ffb03a').multiplyScalar(0.35 + night * 0.65);
    },
    move(elapsed, seconds) {
      const before = since;
      since += elapsed;
      if (isWaiting) {
        since = Infinity;
        const next = raceAmong(boatsIn);
        if (next) {
          race = next;
          isWaiting = false;
          since = 0;
          onScene();
        }
      }
      if (since <= race.takes || isWaiting) {
        sounded += elapsed;
        if (sounded > 0.55) {
          sounded = 0;
          const { throttle } = race.at(isWaiting ? 0 : Math.min(race.takes, since));
          onSound('outboards', boat.position, 0.35 + throttle * 0.65);
        }
        const fall = landsBetween(before, since);
        if (fall > 0) onSound('splash', boat.position, 0.5 + fall * 0.5);
      }
      show(seconds);
    },
  };
}
