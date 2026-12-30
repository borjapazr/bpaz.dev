import {
  AdditiveBlending,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
} from 'three';

import { smoothstep } from '../../domain/entrance/timeline.ts';
import { drop, joint, workAt } from '../../domain/life/shed.ts';
import { arcIn } from '../../domain/life/welder.ts';
import { staysWithin } from '../camera/lookout.ts';
import type { Moving } from './moving.ts';
import { createSpot } from './swords.ts';

const sparks = 90;

/** Each spark is a ribbon between where it is and where it was a moment ago. */
function createSparks() {
  const [corners, own, order]: [number[], number[], number[]] = [[], [], []];
  for (let index = 0; index < sparks; index++) {
    const first = index * 4;
    for (const [side, tail] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ] as const) {
      corners.push(side, tail, 0);
      own.push(index / sparks, (index * 0.618) % 1, (index * 0.377) % 1);
    }
    order.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const shape = new BufferGeometry();
  shape.setIndex(order);
  shape.setAttribute('position', new Float32BufferAttribute(corners, 3));
  shape.setAttribute('own', new Float32BufferAttribute(own, 3));
  const uniforms = { time: { value: 0 }, power: { value: 0 } };
  const mesh = new Mesh(
    shape,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      vertexShader: `attribute vec3 own; uniform float time; uniform float power; varying float heat;
        vec3 flying(float age) {
          float way = own.y * 6.2832;
          float strong = 0.5 + own.z * 1.5;
          vec3 at = vec3(cos(way) * strong, 0.0, sin(way) * strong) * age;
          float up = (0.4 + own.z * 1.9) * age - 4.9 * age * age;
          // On the floor they jump once more, and lower
          float floor_ = ${(-drop + 0.02).toFixed(3)};
          at.y = up < floor_ ? floor_ + (floor_ - up) * 0.22 : up;
          return at;
        }
        void main() {
          float lasts = 0.45 + own.z * 0.5;
          float part = fract(time / lasts + own.x);
          float age = part * lasts;
          vec4 head = modelViewMatrix * vec4(flying(age), 1.0);
          vec4 tail = modelViewMatrix * vec4(flying(max(0.0, age - 0.03)), 1.0);
          vec2 along = normalize(head.xy - tail.xy + vec2(1e-5));
          vec4 seen = mix(head, tail, position.y);
          float thick = max(0.006, -seen.z * 0.00055);
          seen.xy += vec2(-along.y, along.x) * position.x * thick;
          heat = (1.0 - part) * power * (1.0 - position.y * 0.8);
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: `varying float heat; void main() {
          gl_FragColor = vec4(mix(vec3(1.0, 0.36, 0.08), vec3(1.0, 0.93, 0.7), heat) * heat * 1.6, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  staysWithin(mesh, { x: 0, y: -0.5, z: 0 }, 3);
  return { mesh, uniforms };
}

/** Under his roof, the blue light of the arc and what jumps from it. By night it is seen from the road. */
export function createWelder(hour: () => number): Moving {
  const [arc, floor] = [createSpot(1.7, false), createSpot(4.4, true)];
  // What the lamps of the shed leave on its floor
  const lamps = createSpot(5, true);
  const shower = createSparks();
  arc.uniforms.tint.value.set('#bcd8ff');
  floor.uniforms.tint.value.set('#8fbcff');
  arc.mesh.position.set(joint.x, joint.y, joint.z);
  shower.mesh.position.set(joint.x, joint.y, joint.z);
  floor.mesh.position.set(joint.x, joint.y - drop + 0.03, joint.z);
  arc.mesh.name = 'arc';
  lamps.uniforms.tint.value.set('#ffcf8f');
  lamps.mesh.position.set(joint.x + 0.1, joint.y - drop + 0.025, joint.z + 0.2);
  let dark = 0;
  let raining = 0;
  return {
    objects: [lamps.mesh, arc.mesh, floor.mesh, shower.mesh],
    paint({ night, rain }) {
      dark = night;
      raining = rain;
      const lit = smoothstep(0.25, 0.8, night);
      lamps.mesh.visible = lit > 0.01;
      lamps.uniforms.power.value = lit * 0.62;
    },
    move(_, seconds) {
      const power = workAt(hour(), raining) === 'welds' ? arcIn(seconds) : 0;
      const isLit = power > 0.01;
      for (const { mesh } of [arc, floor, shower]) mesh.visible = isLit;
      arc.uniforms.power.value = power * 1.25;
      floor.uniforms.power.value = power * (0.22 + dark * 0.5);
      shower.uniforms.power.value = Math.min(1, power * 1.4);
      shower.uniforms.time.value = seconds;
    },
  };
}
