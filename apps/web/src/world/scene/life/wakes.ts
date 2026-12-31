import {
  BufferAttribute,
  BufferGeometry,
  type Color,
  DoubleSide,
  DynamicDrawUsage,
  type IUniform,
  Mesh,
  ShaderMaterial,
} from 'three';

import type { Route } from '../../domain/life/route.ts';
import type { Sailing } from '../../domain/life/voyage.ts';
import { spray } from './water.ts';

/** Pieces of each wake from the boat to where nothing is left of it. */
const pieces = 14;
const corners = (pieces + 1) * 2;
/** Over the water, in metres: it is on it, and does not lean with the boat. */
const over = 0.07;
/** From the middle of a boat to where the water begins to close behind it. */
const stern = 0.9;

export interface Wakes {
  readonly mesh: Mesh;
  /** Nobody has left anything yet in this picture. */
  begin(seconds: number): void;
  /** What a boat leaves behind it, along the way that it has come. */
  lay(way: Route, going: Sailing, boat: { readonly wake: number }): void;
  /** The same for who goes straight on. */
  layStraight(
    ship: { readonly x: number; readonly z: number; readonly turn: number },
    long: number,
  ): void;
  end(): void;
}

/** It opens as it is left behind. */
const halfOf = (far: number) => 0.42 + far * 0.24;

/**
 * What all the boats leave on the water, in one drawing. Each one was a plane that hung from its boat: it leaned with it,
 * half of it went under the sea, and where the boat turned it went straight on. This one stays where the boat has been.
 */
export function createWakes(many: number, foam: IUniform<Color>): Wakes {
  const shape = new BufferGeometry();
  const points = new Float32Array(many * corners * 3);
  const strengths = new Float32Array(many * corners);
  const sides = new Float32Array(many * corners * 2);
  const order: number[] = [];
  for (let one = 0; one < many; one++)
    for (let piece = 0; piece <= pieces; piece++) {
      const first = one * corners + piece * 2;
      sides.set([piece / pieces, -1, piece / pieces, 1], first * 2);
      if (piece < pieces) order.push(first, first + 1, first + 2, first + 1, first + 3, first + 2);
    }
  const place = new BufferAttribute(points, 3).setUsage(DynamicDrawUsage);
  const strength = new BufferAttribute(strengths, 1).setUsage(DynamicDrawUsage);
  shape.setAttribute('position', place);
  shape.setAttribute('strength', strength);
  shape.setAttribute('at', new BufferAttribute(sides, 2));
  shape.setIndex(order);
  const seconds = { value: 0 };
  const mesh = new Mesh(
    shape,
    new ShaderMaterial({
      uniforms: { foam, seconds },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      vertexShader: `attribute vec2 at; attribute float strength;
        varying vec2 from; varying vec2 place; varying float much;
        void main() {
          from = at;
          much = strength;
          place = position.xz;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `uniform vec3 foam; uniform float seconds;
        varying vec2 from; varying vec2 place; varying float much; ${spray}
        void main() {
          float behind = from.x;
          float side = abs(from.y);
          float bubbles = 0.6 * spray(place * 2.6 + seconds * 0.25) + 0.4 * spray(place * 6.1 - seconds * 0.4);
          // Two lines that open, and between them water that has not settled
          float arms = (1.0 - smoothstep(0.0, 0.24, abs(side - 0.76))) * (1.0 - smoothstep(0.25, 1.0, behind));
          float churn = (1.0 - smoothstep(0.1, 0.62, side)) * (1.0 - smoothstep(0.0, 0.62, behind));
          float broken = smoothstep(0.2, 0.75, bubbles + 0.25 * (1.0 - behind));
          gl_FragColor = vec4(foam, (arms * 0.6 + churn * 0.75) * (0.35 + 0.65 * broken) * much);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.name = 'wakes';
  mesh.renderOrder = 2;
  // They are spread over the whole sea, and only the ones that are seen are laid
  mesh.frustumCulled = false;
  let laid = 0;

  /** Two corners of a wake: so far behind, at both sides of where the boat was. */
  function put(
    piece: number,
    x: number,
    z: number,
    turn: number,
    half: number,
    much: number,
  ): void {
    const first = laid * corners + piece * 2;
    const [east, south] = [Math.sin(turn) * half, Math.cos(turn) * half];
    points.set([x - east, over, z - south, x + east, over, z + south], first * 3);
    strengths.fill(much, first, first + 2);
  }
  return {
    mesh,
    begin(now) {
      seconds.value = now;
      laid = 0;
    },
    lay(way, { metres, pace }, { wake }) {
      if (laid >= many) return;
      for (let piece = 0; piece <= pieces; piece++) {
        const far = wake * (piece / pieces) ** 1.3;
        const { x, z, turn } = way.at(metres - stern - far);
        put(piece, x, z, turn, halfOf(far) * (0.6 + 0.4 * pace), pace);
      }
      laid += 1;
    },
    layStraight({ x, z, turn }, long) {
      if (laid >= many) return;
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      for (let piece = 0; piece <= pieces; piece++) {
        const far = 13 + long * (piece / pieces) ** 1.3;
        put(piece, x - cos * far, z + sin * far, turn, 1.6 + far * 0.12, 0.8);
      }
      laid += 1;
    },
    end() {
      shape.setDrawRange(0, laid * pieces * 6);
      mesh.visible = laid > 0;
      place.needsUpdate = true;
      strength.needsUpdate = true;
    },
  };
}
