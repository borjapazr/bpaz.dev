import { BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial } from 'three';

import type { Point3 } from '../../domain/camera.ts';
import type { Mood } from './moods.ts';

const grains = 20;
const puffs = 24;
const secondsToSettle = 1.7;
/** Dry earth. */
const earth = new Color('#c9b896');

export interface Dust {
  readonly cloud: Points;
  /** Where something has hit the ground, and how hard: 1 is a stone of twelve tons. */
  raise(at: Point3, strength: number): void;
  /** Whether there is still some in the air. */
  move(seconds: number): boolean;
  paint(mood: Mood): void;
}

/** The dust that a heavy thing raises when it falls. A few puffs that are used again and again. */
export function createDust(): Dust {
  const count = grains * puffs;
  const start = new BufferAttribute(new Float32Array(count * 3), 3);
  const way = new BufferAttribute(new Float32Array(count * 3), 3);
  // When it was raised, and how big it gets
  const life = new BufferAttribute(new Float32Array(count * 2).fill(-99), 2);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', start);
  geometry.setAttribute('way', way);
  geometry.setAttribute('life', life);
  const uniforms = {
    seconds: { value: 0 },
    tint: { value: earth.clone() },
  };
  const cloud = new Points(
    geometry,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 way; attribute vec2 life; uniform float seconds; varying float left;
      void main() {
        float age = clamp((seconds - life.x) / ${secondsToSettle.toFixed(1)}, 0.0, 1.0);
        left = seconds < life.x ? 0.0 : 1.0 - age;
        // It goes out fast, stops against the air and stays there
        vec3 at = position + way * (1.0 - exp(-4.0 * age));
        vec4 seen = viewMatrix * vec4(at, 1.0);
        gl_Position = projectionMatrix * seen;
        gl_PointSize = left > 0.0 ? clamp(life.y * (0.7 + 1.7 * age) * 1900.0 / -seen.z, 0.0, 360.0) : 0.0;
      }`,
      fragmentShader: `uniform vec3 tint; varying float left;
      void main() {
        float far = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(tint, (1.0 - smoothstep(0.0, 1.0, far)) * left * sqrt(left) * 0.62);
        #include <colorspace_fragment>
      }`,
    }),
  );
  cloud.frustumCulled = false;
  cloud.visible = false;
  let next = 0;
  let now = 0;
  let until = 0;

  return {
    cloud,
    raise(at, strength) {
      for (let grain = 0; grain < grains; grain++) {
        const index = next * grains + grain;
        const angle = (grain / grains) * Math.PI * 2 + Math.random();
        const far = strength * (0.8 + Math.random() * 2.2);
        start.setXYZ(
          index,
          at.x + Math.cos(angle) * 0.6,
          at.y + 0.15,
          at.z + Math.sin(angle) * 0.6,
        );
        way.setXYZ(
          index,
          Math.cos(angle) * far,
          strength * (0.4 + Math.random() * 1.1),
          Math.sin(angle) * far,
        );
        life.setXY(index, now, strength * (0.6 + Math.random() * 0.9));
      }
      next = (next + 1) % puffs;
      for (const attribute of [start, way, life]) attribute.needsUpdate = true;
      until = now + secondsToSettle;
      cloud.visible = true;
    },
    move(seconds) {
      now = seconds;
      uniforms.seconds.value = seconds;
      if (seconds > until) cloud.visible = false;
      return cloud.visible;
    },
    paint({ night }) {
      uniforms.tint.value.copy(earth).multiplyScalar(1 - night * 0.72);
    },
  };
}
