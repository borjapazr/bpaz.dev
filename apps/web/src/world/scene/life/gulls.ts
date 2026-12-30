import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
} from 'three';

import { staysWithin } from '../camera/lookout.ts';
import type { Mood } from '../sky/moods.ts';
import type { Moving } from './moving.ts';

/** Where they fly round, how high and how many. No two of them fly the same way: `first` goes on counting. */
const flocks = [
  { x: -44, y: 15, z: 13, reach: 11, many: 7, first: 0 },
  { x: -21, y: 14, z: 56, reach: 10, many: 6, first: 7 },
  { x: 48, y: 21, z: -90, reach: 9, many: 5, first: 13 },
] as const;
type Flock = (typeof flocks)[number];

/**
 * A body with its tail, and two wings that bend at the elbow and end in a point. The mark says how
 * far from the body each corner is, which is how much it goes up and down.
 */
function createGull(): BufferGeometry {
  const points: number[] = [];
  const wings: number[] = [];
  const corner = (x: number, y: number, z: number) => {
    points.push(x, y, z);
    wings.push(Math.abs(x) / span);
  };
  const triangle = (...corners: readonly (readonly [number, number, number])[]) => {
    for (const [x, y, z] of corners) corner(x, y, z);
  };
  const span = 0.66;
  for (const side of [-1, 1]) {
    const [root, tail] = [
      [side * 0.03, 0, 0.09],
      [side * 0.03, 0, -0.06],
    ] as const;
    const [elbow, behind] = [
      [side * 0.3, 0.02, 0.12],
      [side * 0.3, 0.02, -0.01],
    ] as const;
    const tip = [side * span, 0, -0.06] as const;
    triangle(root, elbow, tail);
    triangle(tail, elbow, behind);
    triangle(behind, elbow, tip);
  }
  const [beak, end] = [
    [0, 0.01, 0.2],
    [0, 0, -0.2],
  ] as const;
  for (const side of [-1, 1]) {
    triangle(beak, [side * 0.045, 0.02, 0.04], [0, 0.045, 0.02]);
    triangle([side * 0.045, 0.02, 0.04], end, [0, 0.045, 0.02]);
    triangle([0, 0.02, -0.12], [side * 0.05, 0.01, -0.22], end);
  }
  const gull = new BufferGeometry();
  gull.setAttribute('position', new BufferAttribute(Float32Array.from(points), 3));
  gull.setAttribute('wing', new BufferAttribute(Float32Array.from(wings), 1));
  return gull;
}

/** The ones of a harbour: where the circle of each one is, how wide, and how it flies. */
function createFlock(gull: BufferGeometry, material: ShaderMaterial, flock: Flock): Mesh {
  const { x, y, z, reach, many, first } = flock;
  const [homes, ways] = [new Float32Array(many * 4), new Float32Array(many * 4)];
  for (let index = 0; index < many; index++) {
    const own = ((first + index) * 0.618) % 1;
    homes.set(
      [
        x + (own - 0.5) * reach,
        y + own * 5,
        z + (((own * 7) % 1) - 0.5) * reach,
        reach * (0.45 + own * 0.6),
      ],
      index * 4,
    );
    // Speed and direction, where it starts and how it beats
    ways.set(
      [(index % 3 === 0 ? -1 : 1) * (0.2 + own * 0.12), own * 40, 5 + own * 3, own],
      index * 4,
    );
  }
  const shape = new InstancedBufferGeometry();
  shape.setAttribute('position', gull.getAttribute('position'));
  shape.setAttribute('wing', gull.getAttribute('wing'));
  shape.setAttribute('home', new InstancedBufferAttribute(homes, 4));
  shape.setAttribute('way', new InstancedBufferAttribute(ways, 4));
  shape.instanceCount = many;
  const mesh = new Mesh(shape, material);
  mesh.name = 'gulls';
  staysWithin(mesh, { x, y: y + 2.5, z }, reach * 1.8 + 4);
  return mesh;
}

/** Seagulls over the harbours. They go round, glide and beat their wings now and then. */
export function createGulls(): Moving {
  const uniforms = { seconds: { value: 0 }, light: { value: 1 } };
  const material = new ShaderMaterial({
    uniforms,
    side: DoubleSide,
    vertexShader: `attribute float wing; attribute vec4 home; attribute vec4 way;
      uniform float seconds; varying float tip;
      void main() {
        tip = wing;
        float turn = seconds * way.x + way.y;
        float beating = smoothstep(0.1, 0.6, sin(seconds * 0.35 + way.y));
        float beat = sin(seconds * way.z + way.y) * 0.34 * beating + 0.14;
        vec3 p = position;
        p.y += wing * beat;
        // It leans into the turn, and its nose follows the circle
        float lean = sign(way.x) * 0.45;
        p.xy = mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * p.xy;
        float nose = -turn + (way.x > 0.0 ? 0.0 : 3.14159);
        p.xz = mat2(cos(nose), sin(nose), -sin(nose), cos(nose)) * p.xz;
        vec3 place = home.xyz + vec3(cos(turn) * home.w, sin(seconds * 0.3 + way.y) * 0.8, sin(turn) * home.w);
        gl_Position = projectionMatrix * viewMatrix * vec4(place + p, 1.0);
      }`,
    fragmentShader: `uniform float light; varying float tip; void main() {
        gl_FragColor = vec4(mix(vec3(0.96, 0.97, 0.98), vec3(0.32, 0.35, 0.4), smoothstep(0.62, 1.0, tip)) * light, 1.0);
      }`,
  });
  const gull = createGull();
  const everybody = flocks.map((flock) => createFlock(gull, material, flock));
  return {
    objects: everybody,
    paint({ night, rain }: Mood) {
      // At night they sleep, and in a storm too
      for (const one of everybody) one.visible = night < 0.6 && rain < 0.95;
      uniforms.light.value = 1 - night * 0.5;
    },
    move(_, seconds) {
      uniforms.seconds.value = seconds;
    },
  };
}
