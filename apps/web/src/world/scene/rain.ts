import { BufferAttribute, BufferGeometry, LineSegments, ShaderMaterial, Vector3 } from 'three';

import type { Mood } from './moods.ts';

const drops = 1500;

/** Rain round whoever is looking: it does not rain on what nobody sees. */
export function createRain(): {
  readonly lines: LineSegments;
  paint(mood: Mood): void;
  move(seconds: number, eye: Vector3, target: Vector3): void;
} {
  // Each drop is a line: its two ends have the same place, and a mark for which one it is
  const places = new Float32Array(drops * 6);
  let seed = 41;
  const chance = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  for (let drop = 0; drop < drops; drop++) {
    const [x, y, z] = [chance() - 0.5, chance(), chance() - 0.5];
    places.set([x, y, z, x, y + 0.03 + chance() * 0.02, z], drop * 6);
  }
  const uniforms = {
    seconds: { value: 0 },
    centre: { value: new Vector3() },
    room: { value: 30 },
    rain: { value: 0 },
    day: { value: 1 },
  };
  const lines = new LineSegments(
    new BufferGeometry().setAttribute('position', new BufferAttribute(places, 3)),
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float seconds; uniform float room; uniform vec3 centre; varying float near;
      void main() {
        float fallen = seconds * (0.85 + fract(position.x * 17.0) * 0.3);
        float height = position.y - floor(position.y - fallen) - fallen;
        vec3 place = centre + vec3((position.x - height * 0.12) * room * 1.5, (height - 0.25) * room * 0.8, position.z * room);
        vec4 seen = viewMatrix * vec4(place, 1.0);
        near = smoothstep(room * 0.2, room * 0.6, -seen.z);
        gl_Position = projectionMatrix * seen;
      }`,
      fragmentShader: `uniform float rain; uniform float day; varying float near;
      void main() {
        gl_FragColor = vec4(mix(vec3(0.5, 0.62, 0.8), vec3(0.94, 0.97, 1.0), day), rain * 0.4 * near);
      }`,
    }),
  );
  lines.frustumCulled = false;
  lines.renderOrder = 8;
  lines.visible = false;
  return {
    lines,
    paint({ rain, night }) {
      uniforms.rain.value = rain;
      uniforms.day.value = 1 - night;
      lines.visible = rain > 0.02;
    },
    move(seconds, eye, target) {
      uniforms.seconds.value = seconds;
      uniforms.centre.value.lerpVectors(eye, target, 0.45);
      uniforms.room.value = Math.min(60, Math.max(8, eye.distanceTo(target) * 0.55));
    },
  };
}
