import {
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';

export interface Smoke {
  readonly mesh: InstancedMesh;
  readonly colour: { readonly value: Color };
  /** One more puff: where it begins, where it goes in metres per second, how big it gets and how long it lasts. */
  puff(at: Point3, way: Point3, size: number, lasts: number): void;
  /** Whether there is still some in the air. */
  move(elapsed: number): boolean;
}

/** Mist over the water and the smoke of a gun: soft balls that open and go. The same few, used again and again. */
export function createSmoke(puffs: number): Smoke {
  const colour = { value: new Color('#e8e4df') };
  const start = new InstancedBufferAttribute(new Float32Array(puffs * 3), 3);
  const way = new InstancedBufferAttribute(new Float32Array(puffs * 3), 3);
  /** When it was born, how long it lasts and how big it gets. */
  const life = new InstancedBufferAttribute(new Float32Array(puffs * 3), 3);
  for (let index = 0; index < puffs; index++) life.setXYZ(index, -99, 1, 0);
  const seconds = { value: 0 };
  const shape = new PlaneGeometry(2, 2);
  shape.setAttribute('start', start);
  shape.setAttribute('way', way);
  shape.setAttribute('life', life);
  const mesh = new InstancedMesh(
    shape,
    new ShaderMaterial({
      uniforms: { colour, seconds },
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 start; attribute vec3 way; attribute vec3 life;
      uniform float seconds; varying vec2 at; varying float thick; varying float own;
      void main() {
        float age = (seconds - life.x) / life.y;
        own = fract(start.x * 7.31 + life.x * 3.7);
        thick = age < 0.0 || age > 1.0 ? 0.0 : smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.25, 1.0, age));
        float turn = own * 6.28 + age * 0.7;
        at = uv * 2.0 - 1.0;
        vec2 corner = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * position.xy;
        // It opens at once, and then it only floats
        float gone = life.y * (1.0 - exp(-age * 3.0)) / 3.0;
        vec4 seen = viewMatrix * vec4(start + way * gone, 1.0);
        seen.xy += corner * life.z * (0.3 + 0.7 * sqrt(max(age, 0.0))) * step(0.001, thick);
        gl_Position = projectionMatrix * seen;
      }`,
      fragmentShader: `uniform vec3 colour; varying vec2 at; varying float thick; varying float own;
      void main() {
        float far = length(at);
        float lumps = sin(at.x * 5.0 + own * 20.0) * sin(at.y * 6.0 + own * 33.0) * 0.16 + sin(at.x * 11.0 - at.y * 9.0 + own * 50.0) * 0.07;
        float body = 1.0 - smoothstep(0.25, 1.0, far + lumps);
        gl_FragColor = vec4(colour * (0.9 + 0.16 * at.y), body * thick * 0.62);
        #include <colorspace_fragment>
      }`,
    }),
    puffs,
  );
  for (let index = 0; index < puffs; index++) mesh.setMatrixAt(index, new Matrix4());
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.visible = false;
  let next = 0;
  let until = 0;
  return {
    mesh,
    colour,
    puff(at, { x, y, z }, size, lasts) {
      start.setXYZ(next, at.x, at.y, at.z);
      way.setXYZ(next, x, y, z);
      life.setXYZ(next, seconds.value, lasts, size);
      for (const one of [start, way, life]) one.needsUpdate = true;
      next = (next + 1) % puffs;
      until = Math.max(until, seconds.value + lasts);
    },
    move(elapsed) {
      seconds.value += elapsed;
      mesh.visible = seconds.value < until;
      return mesh.visible;
    },
  };
}
