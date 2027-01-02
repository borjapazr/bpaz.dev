import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  Mesh,
  NormalBlending,
  ShaderMaterial,
} from 'three';

import type { HeightMap } from '../../domain/height-map.ts';
import { smoothLoop } from '../../domain/loop.ts';
import { outlineOf, type Round } from '../../domain/nearest-place.ts';

const steps = 128;
/**
 * How many metres the line comes towards the eye, at most. The ground is steeper than the line knows, and without this it
 * would go under it. With more, what is behind the thing that it goes round is drawn over it.
 */
const mostTowardsTheEye = 1.2;
/** Under this there is water, and water is flat. */
const shore = 0.05;

/** A strip that follows the ground round a place. Both of its edges have the same base points. */
function createStrip(): { geometry: BufferGeometry; places: Float32Array } {
  const places = new Float32Array((steps + 1) * 2 * 3);
  const marks = new Float32Array((steps + 1) * 2 * 2);
  const corners: number[] = [];
  for (let step = 0; step <= steps; step++) {
    marks.set([step / steps, -1, step / steps, 1], step * 4);
    if (step < steps) {
      const at = step * 2;
      corners.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(places, 3));
  // How far along the turn, and which edge of the strip
  geometry.setAttribute('mark', new BufferAttribute(marks, 2));
  geometry.setIndex(corners);
  return { geometry, places };
}

/** Half of what there is from one side to the other, whatever its shape. */
function radiusOf(round: readonly { readonly x: number; readonly z: number }[]): number {
  const half = round.length / 2;
  const across = round.slice(0, half).map(({ x, z }, index) => {
    const other = round[index + half] ?? { x, z };
    return Math.hypot(other.x - x, other.z - z);
  });
  return across.reduce((sum, metres) => sum + metres, 0) / across.length / 2;
}

export interface Halo {
  readonly group: Group;
  /** Round a place, or none. */
  show(spot: Round | null): void;
  /** True while something is moving. */
  update(elapsed: number, distance: number): boolean;
}

/**
 * What tells that a place can be pressed: a line that goes round it, drawn by a pen, and a light
 * that comes up from the ground. No icons over the landscape.
 */
export function createHalo(ground: HeightMap): Halo {
  const strip = createStrip();
  const uniforms = {
    drawn: { value: 0 },
    power: { value: 0 },
    width: { value: 0.3 },
    height: { value: 4 },
    most: { value: mostTowardsTheEye },
  };
  const line = new Mesh(
    strip.geometry,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: NormalBlending,
      vertexShader: `attribute vec2 mark; uniform float width; uniform float most;
      varying vec2 at; void main() {
        at = mark;
        vec2 out_ = normalize(position.xz);
        vec3 place = position + vec3(out_.x, 0.0, out_.y) * mark.y * width;
        vec4 seen = modelViewMatrix * vec4(place, 1.0);
        float away = length(seen.xyz);
        // The same dot of the screen, a bit nearer: on top of the ground, and behind what it goes round
        seen.xyz *= 1.0 - min(most, 0.0006 * away * away) / away;
        gl_Position = projectionMatrix * seen;
      }`,
      fragmentShader: `uniform float drawn; uniform float power; varying vec2 at; void main() {
        float ink = (1.0 - smoothstep(0.35, 1.0, abs(at.y))) * (1.0 - smoothstep(drawn - 0.02, drawn, at.x));
        gl_FragColor = vec4(1.0, 0.95, 0.8, ink * power);
        #include <colorspace_fragment>
      }`,
    }),
  );
  const light = new Mesh(
    strip.geometry,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      vertexShader: `attribute vec2 mark; uniform float height; varying vec2 at; void main() {
        at = mark;
        vec3 place = position + vec3(0.0, (mark.y * 0.5 + 0.5) * height, 0.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 1.0);
      }`,
      fragmentShader: `uniform float drawn; uniform float power; varying vec2 at; void main() {
        float up = 1.0 - (at.y * 0.5 + 0.5);
        gl_FragColor = vec4(vec3(1.0, 0.84, 0.52) * up * up * 0.3 * power * (1.0 - smoothstep(drawn - 0.1, drawn, at.x)), 1.0);
      }`,
    }),
  );
  const group = new Group();
  for (const mesh of [light, line]) {
    mesh.frustumCulled = false;
    mesh.renderOrder = 6;
    group.add(mesh);
  }
  group.visible = false;
  let shown: Round | null = null;

  function goRound(spot: Round): void {
    const { reach } = spot;
    group.position.set(spot.x, 0, spot.z);
    const round = outlineOf(spot, steps).map(({ x, z }) => ({ x: x - spot.x, z: z - spot.z }));
    const tops = round.map(({ x, z }) => ground.at(spot.x + x, spot.z + z));
    const heights = smoothLoop(
      tops.map((top) => Math.max(shore, top)),
      radiusOf(round),
    );
    uniforms.most.value = tops.every((top) => top <= shore) ? 0 : mostTowardsTheEye;
    for (let step = 0; step <= steps; step++) {
      const { x, z } = round[step % steps] ?? { x: 0, z: 0 };
      const y = (heights[step % steps] ?? 0) + 0.3;
      strip.places.set([x, y, z, x, y, z], step * 6);
    }
    strip.geometry.getAttribute('position').needsUpdate = true;
    uniforms.height.value = Math.min(6, Math.max(1.4, reach * 0.42));
  }

  return {
    group,
    show(spot) {
      if (spot === shown) return;
      shown = spot;
      if (!spot) return;
      goRound(spot);
      uniforms.drawn.value = 0;
      uniforms.power.value = 0;
      group.visible = true;
    },
    update(elapsed, distance) {
      if (!group.visible) return false;
      const goal = shown ? 1 : 0;
      const left = goal - uniforms.power.value;
      uniforms.power.value += left * (1 - Math.exp(-elapsed * (shown ? 7 : 9)));
      if (shown) uniforms.drawn.value = Math.min(1.02, uniforms.drawn.value + elapsed * 2.1);
      uniforms.width.value = Math.min(0.7, Math.max(0.05, distance * 0.0028));
      if (!shown && uniforms.power.value < 0.02) group.visible = false;
      return Math.abs(left) > 0.004 || uniforms.drawn.value < 1.02;
    },
  };
}
