import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Mesh,
  type PerspectiveCamera,
  ShaderMaterial,
  Vector3,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';
import {
  boltOf,
  flashAt,
  stepsOfBolt,
  type Strike,
  strikeAt,
  thunderOf,
} from '../../domain/lightning.ts';
import type { Mood } from './moods.ts';

/** From the clouds to the sea, in metres, and how wide its light is at its sides. */
const tall = 190;
const wide = 7;
const pieces = stepsOfBolt.trunk + stepsOfBolt.branch * stepsOfBolt.branches;

export interface Lightning {
  readonly bolt: Mesh;
  /** Where it falls, and how much light it gives now: for the sky, the sea and everything else. */
  readonly flash: { readonly at: Vector3; readonly power: number };
  paint(mood: Mood): void;
  /** Says whether something has changed in the picture. */
  move(elapsed: number, camera: PerspectiveCamera): boolean;
}

interface Options {
  /** Whoever asks for less movement has the storm without its flashes. */
  readonly calm: boolean;
  readonly onThunder: (at: Point3, loud: number) => void;
}

/**
 * The lightning of a storm, over the horizon and mostly where the visitor looks. One shape for all of them: each one that
 * falls writes its own way on it.
 */
export function createLightning({ calm, onThunder }: Options): Lightning {
  const places = new BufferAttribute(new Float32Array(pieces * 4 * 3), 3).setUsage(
    DynamicDrawUsage,
  );
  /** How far each corner is from the middle of its line, from -1 to 1, and how bright its line is. */
  const looks = new BufferAttribute(new Float32Array(pieces * 4 * 2), 2);
  const order: number[] = [];
  for (let piece = 0; piece < pieces; piece++) {
    const bright = piece < stepsOfBolt.trunk ? 1 : 0.42;
    for (const [corner, aside] of [-1, 1, -1, 1].entries())
      looks.setXY(piece * 4 + corner, aside, bright);
    const first = piece * 4;
    order.push(first, first + 1, first + 2, first + 1, first + 3, first + 2);
  }
  const power = { value: 0 };
  const bolt = new Mesh(
    new BufferGeometry()
      .setAttribute('position', places)
      .setAttribute('look', looks)
      .setIndex(order),
    new ShaderMaterial({
      uniforms: { power },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      vertexShader: `attribute vec2 look; varying vec2 seen; void main() {
        seen = look;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
      fragmentShader: `uniform float power; varying vec2 seen; void main() {
        float away = abs(seen.x);
        float heart = exp(-away * away * 72.0);
        float air = exp(-away * 4.6) * (1.0 - smoothstep(0.7, 1.0, away));
        gl_FragColor = vec4((vec3(1.0, 0.98, 1.0) * heart + vec3(0.42, 0.52, 1.0) * air * 0.5) * power * seen.y, 1.0);
      }`,
    }),
  );
  bolt.name = 'lightning';
  bolt.frustumCulled = false;
  bolt.renderOrder = 6;
  bolt.visible = false;

  const at = new Vector3();
  const looksTo = new Vector3();
  const aside = new Vector3();
  let storm = 0;
  let seconds = 0;
  let fallen = -1;
  let light = 0;
  /** The thunder that is on its way. */
  let comes: { wait: number; readonly loud: number } | null = null;

  /** Writes its way, facing whoever looks. It lasts so little that nobody can go round it. */
  function fall({ index, aside: turn, far }: Strike, camera: PerspectiveCamera): void {
    camera.getWorldDirection(looksTo);
    const way = Math.atan2(looksTo.x, looksTo.z) + turn;
    at.set(camera.position.x + Math.sin(way) * far, 0, camera.position.z + Math.cos(way) * far);
    aside.set(Math.cos(way), 0, -Math.sin(way));
    let piece = 0;
    for (const { points } of boltOf(index)) {
      for (let step = 1; step < points.length; step++) {
        for (const [end, [side, up] = [0, 0]] of [points[step - 1], points[step]].entries())
          for (const [corner, half] of [-wide, wide].entries()) {
            const across = side * tall + half;
            places.setXYZ(
              piece * 4 + end * 2 + corner,
              at.x + aside.x * across,
              up * tall,
              at.z + aside.z * across,
            );
          }
        piece++;
      }
    }
    places.needsUpdate = true;
  }

  return {
    bolt,
    flash: {
      at,
      get power() {
        return light;
      },
    },
    paint(mood) {
      ({ storm } = mood);
    },
    move(elapsed, camera) {
      if (comes) {
        comes.wait -= elapsed;
        if (comes.wait <= 0) {
          onThunder(at, comes.loud);
          comes = null;
        }
      }
      // It needs the sky already black: before that nobody expects it
      if (calm || storm < 0.8) {
        const wasLit = light > 0;
        light = 0;
        bolt.visible = false;
        return wasLit;
      }
      seconds += elapsed;
      const strike = strikeAt(seconds);
      if (strike && strike.index !== fallen) {
        fallen = strike.index;
        fall(strike, camera);
        comes = thunderOf(strike);
      }
      const before = light;
      light = strike ? flashAt(strike.since) : 0;
      power.value = light;
      bolt.visible = light > 0.02;
      return light > 0 || before > 0;
    },
  };
}
