import { BufferAttribute, BufferGeometry, LineSegments, ShaderMaterial, Vector3 } from 'three';

import type { Mood } from './moods.ts';

/** All of them only in a storm. What falls on a usual day is a part. */
const drops = 2800;
/** On a phone the same drops fall on a strip five times narrower, and one sees only them. */
const onPhone = 0.5;
/** From how far the map is seen as a whole, in metres. There the rain is a veil: it says that it rains, and no more. */
const asAWhole = [70, 260] as const;

/** Rain round whoever is looking: it does not rain on what nobody sees. */
export function createRain(isPhone: boolean): {
  readonly lines: LineSegments;
  paint(mood: Mood): void;
  move(seconds: number, eye: Vector3, target: Vector3): void;
} {
  // Each drop is a line: its two ends have the same place, and how much higher the second one is
  const places = new Float32Array(drops * 6);
  const ends = new Float32Array(drops * 2);
  let seed = 41;
  const chance = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  for (let drop = 0; drop < drops; drop++) {
    const [x, y, z] = [chance() - 0.5, chance(), chance() - 0.5];
    places.set([x, y, z, x, y, z], drop * 6);
    ends[drop * 2 + 1] = 0.03 + chance() * 0.02;
  }
  const uniforms = {
    seconds: { value: 0 },
    centre: { value: new Vector3() },
    room: { value: 30 },
    rain: { value: 0 },
    veil: { value: 1 },
    storm: { value: 0 },
    day: { value: 1 },
  };
  const lines = new LineSegments(
    new BufferGeometry()
      .setAttribute('position', new BufferAttribute(places, 3))
      .setAttribute('rises', new BufferAttribute(ends, 1)),
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute float rises; uniform float seconds; uniform float room; uniform float storm; uniform vec3 centre; varying float near;
      void main() {
        float fallen = seconds * (0.85 + fract(position.x * 17.0) * 0.3);
        float height = position.y - floor(position.y - fallen) - fallen + rises * (1.0 + storm * 1.1);
        // The wind of a storm comes in gusts, and leans it as much as it falls. From above nobody sees it fall: there
        // only the wind is seen, and it would be a rain that goes across the map
        float above = smoothstep(0.6, 0.97, abs(viewMatrix[1][2]));
        float slant = 0.12 + storm * (0.42 + 0.1 * sin(seconds * 0.9)) * (1.0 - 0.8 * above);
        vec3 place = centre + vec3((position.x - (height - 0.5) * slant) * room * 1.5, (height - 0.25) * room * 0.8, position.z * room);
        vec4 seen = viewMatrix * vec4(place, 1.0);
        near = smoothstep(room * 0.2, room * 0.6, -seen.z);
        gl_Position = projectionMatrix * seen;
      }`,
      fragmentShader: `uniform float rain; uniform float veil; uniform float day; varying float near;
      void main() {
        gl_FragColor = vec4(mix(vec3(0.5, 0.62, 0.8), vec3(0.94, 0.97, 1.0), day), rain * veil * near);
      }`,
    }),
  );
  lines.frustumCulled = false;
  lines.renderOrder = 8;
  lines.visible = false;
  let hurry = 1;
  let before = 0;
  return {
    lines,
    paint({ rain, storm, night }) {
      uniforms.rain.value = rain;
      uniforms.storm.value = storm;
      hurry = 1 + storm * 0.75;
      // Two points for each drop. A drizzle is few of them, and not many that can hardly be seen
      const share = (rain * 0.5 + storm * 0.5) * (isPhone ? onPhone : 1);
      lines.geometry.setDrawRange(0, 2 * Math.round(drops * share));
      uniforms.day.value = 1 - night;
      lines.visible = rain > 0.02;
    },
    move(seconds, eye, target) {
      uniforms.seconds.value += Math.max(0, Math.min(0.2, seconds - before)) * hurry;
      before = seconds;
      uniforms.centre.value.lerpVectors(eye, target, 0.45);
      const away = eye.distanceTo(target);
      uniforms.room.value = Math.min(60, Math.max(8, away * 0.55));
      const [from, to] = asAWhole;
      uniforms.veil.value = 0.4 - 0.26 * Math.min(1, Math.max(0, (away - from) / (to - from)));
    },
  };
}
