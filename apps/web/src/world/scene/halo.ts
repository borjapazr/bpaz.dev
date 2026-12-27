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

import type { HeightMap } from '../domain/height-map.ts';
import type { Spot } from '../domain/nearest-place.ts';

const steps = 128;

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

export interface Halo {
  readonly group: Group;
  /** Round a place, or none. */
  show(spot: Spot | null): void;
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
  };
  const line = new Mesh(
    strip.geometry,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: NormalBlending,
      vertexShader: `attribute vec2 mark; uniform float width;
      varying vec2 at; void main() {
        at = mark;
        vec2 out_ = normalize(position.xz);
        vec3 place = position + vec3(out_.x, 0.0, out_.y) * mark.y * width;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 1.0);
        // On top of the ground it goes round, also where the ground is steeper than it knows
        gl_Position.z -= 0.0012 * gl_Position.w;
      }`,
      fragmentShader: `uniform float drawn; uniform float power; varying vec2 at; void main() {
        float ink = smoothstep(1.0, 0.35, abs(at.y)) * smoothstep(drawn, drawn - 0.02, at.x);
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
        gl_FragColor = vec4(vec3(1.0, 0.84, 0.52) * up * up * 0.3 * power * smoothstep(drawn, drawn - 0.1, at.x), 1.0);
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
  let shown: Spot | null = null;

  function goRound(spot: Spot): void {
    const { reach } = spot;
    group.position.set(spot.x, 0, spot.z);
    const round = Array.from({ length: steps + 1 }, (_, step) => {
      // It starts where the camera usually is, so its beginning is seen
      const angle = Math.PI * 0.75 + (step / steps) * Math.PI * 2;
      const [x, z] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
      return { x, z, y: Math.max(0.05, ground.at(spot.x + x, spot.z + z)) };
    });
    for (const [step, { x, z }] of round.entries()) {
      // A hand does not follow every stone: it goes over the highest of what is near
      const near = [-3, -2, -1, 0, 1, 2, 3].map((by) => round[(step + by + steps) % steps]?.y ?? 0);
      const y =
        (Math.max(...near) + near.reduce((sum, one) => sum + one, 0) / near.length) / 2 + 0.3;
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
