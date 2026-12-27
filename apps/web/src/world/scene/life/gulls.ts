import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
} from 'three';

import type { Mood } from '../moods.ts';
import type { Moving } from './moving.ts';

/** Where they fly round, how high and how many. */
const flocks = [
  { x: -44, y: 15, z: 13, reach: 11, many: 7 },
  { x: -21, y: 14, z: 56, reach: 10, many: 6 },
  { x: 48, y: 21, z: -90, reach: 9, many: 5 },
] as const;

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

/** Seagulls over the harbours. They go round, glide and beat their wings now and then. */
export function createGulls(): Moving {
  const many = flocks.reduce((sum, flock) => sum + flock.many, 0);
  const homes = new Float32Array(many * 4);
  const ways = new Float32Array(many * 4);
  let gull = 0;
  for (const { x, y, z, reach, many: here } of flocks) {
    for (let index = 0; index < here; index++) {
      const own = (gull * 0.618) % 1;
      homes.set(
        [x + (own - 0.5) * reach, y + own * 5, z + (((own * 7) % 1) - 0.5) * reach],
        gull * 4,
      );
      homes[gull * 4 + 3] = reach * (0.45 + own * 0.6);
      // Speed and direction, where it starts and how it beats
      ways.set(
        [(index % 3 === 0 ? -1 : 1) * (0.2 + own * 0.12), own * 40, 5 + own * 3, own],
        gull * 4,
      );
      gull++;
    }
  }
  const shape = createGull();
  const flock = new InstancedBufferGeometry();
  flock.setAttribute('position', shape.getAttribute('position'));
  flock.setAttribute('wing', shape.getAttribute('wing'));
  flock.setAttribute('home', new InstancedBufferAttribute(homes, 4));
  flock.setAttribute('way', new InstancedBufferAttribute(ways, 4));
  flock.instanceCount = many;
  const uniforms = { seconds: { value: 0 }, light: { value: 1 } };
  const mesh = new Mesh(
    flock,
    new ShaderMaterial({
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
    }),
  );
  mesh.frustumCulled = false;
  return {
    objects: [mesh],
    paint({ night, rain }: Mood) {
      // At night they sleep, and in a storm too
      mesh.visible = night < 0.6 && rain < 0.95;
      uniforms.light.value = 1 - night * 0.5;
    },
    move(_, seconds) {
      uniforms.seconds.value = seconds;
    },
  };
}
