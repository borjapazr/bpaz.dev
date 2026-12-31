import type { CameraView } from '@bpaz/map-data';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  ShaderMaterial,
  Vector4,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { galicianTime } from '../../domain/hours.ts';
import { createParty } from '../../domain/party.ts';
import { isNewYear } from '../../domain/year.ts';
import type { Mood } from './moods.ts';

const sparks = 110;
/** Each spark is followed by its own trail, a bit later and a bit darker. */
const trail = 5;
const shells = 6;
const secondsToDie = 2.1;

/** How often the clock is looked at, in case the year has just begun. */
const betweenLooks = 20;

interface Options {
  /** What the visitor is looking at: the fireworks go up over it. */
  readonly view: () => CameraView;
  /** One has gone off, and how big it is. */
  readonly onBurst: (at: Point3, size: number) => void;
}

export interface Fireworks {
  readonly sky: Points;
  /** A few seconds of party. */
  begin(): void;
  /** Whether there is still any in the sky. */
  move(elapsed: number, seconds: number): boolean;
  paint(mood: Mood): void;
}

/**
 * Fireworks. Six shells at most, and all of them are one drawing. They go up for whoever knows the
 * oldest code, and for everybody when the year begins in Galicia.
 */
export function createFireworks({ view, onBurst }: Options): Fireworks {
  const count = sparks * trail * shells;
  const ways = new Float32Array(count * 3);
  const owners = new Float32Array(count * 2);
  for (let first = 0; first < count; first += trail) {
    const angle = Math.random() * Math.PI * 2;
    const up = Math.random() * 2 - 1;
    const flat = Math.sqrt(1 - up * up);
    const far = 0.75 + Math.random() * 0.25;
    for (let behind = 0; behind < trail; behind++) {
      const point = first + behind;
      ways.set([Math.cos(angle) * flat * far, up * far, Math.sin(angle) * flat * far], point * 3);
      owners.set([Math.floor(point / (sparks * trail)), behind], point * 2);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(ways, 3));
  // Which shell it belongs to, and its place in the trail
  geometry.setAttribute('shell', new BufferAttribute(owners, 2));
  // Where each one is and when it went off; its colour and its size
  const places = Array.from({ length: shells }, () => new Vector4(0, 0, 0, -99));
  const colours = Array.from({ length: shells }, () => new Vector4(1, 1, 1, 1));
  const uniforms = {
    seconds: { value: 0 },
    day: { value: 0 },
    places: { value: places },
    colours: { value: colours },
  };
  const sky = new Points(
    geometry,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `attribute vec2 shell; uniform vec4 places[${shells}]; uniform vec4 colours[${shells}];
      uniform float seconds; varying vec3 tint; varying float left;
      void main() {
        int own = int(shell.x + 0.5);
        float age = (seconds - places[own].w - shell.y * 0.035) / ${secondsToDie.toFixed(1)};
        bool isUp = age > 0.0 && age < 1.0;
        left = clamp(1.0 - age, 0.0, 1.0);
        tint = colours[own].rgb * (1.0 - shell.y * 0.17);
        float size = colours[own].w;
        // It opens at once, stops against the air, and what is left of it falls
        vec3 at = places[own].xyz + position * (1.0 - pow(left, 3.4)) * 3.6 * size;
        at.y -= age * age * 2.2 * size;
        vec4 seen = viewMatrix * vec4(at, 1.0);
        gl_Position = isUp ? projectionMatrix * seen : vec4(2.0, 2.0, 2.0, 1.0);
        float wide = 470.0 * size / -seen.z * (1.0 - shell.y * 0.13) * (0.45 + 0.55 * left);
        gl_PointSize = clamp(wide, 1.5, 30.0);
      }`,
      fragmentShader: `uniform float day; varying vec3 tint; varying float left;
      void main() {
        float far = length(gl_PointCoord - 0.5) * 2.0;
        if (far > 1.0) discard;
        vec3 core = mix(tint, vec3(1.0), (1.0 - smoothstep(0.0, 0.4, far)) * 0.55 * left * left);
        float power = pow(left, 0.8) * (1.0 - far) * 0.62;
        gl_FragColor = vec4(mix(core, vec3(0.9), day * 0.4) * power, 1.0);
        #include <colorspace_fragment>
      }`,
    }),
  );
  sky.frustumCulled = false;
  sky.visible = false;
  const colour = new Color();
  const party = createParty();
  let next = 0;
  let until = 0;
  let sinceLooked = 0;

  function burst(seconds: number): void {
    const { x, y, z, distance } = view();
    const size = Math.min(5.5, Math.max(0.7, distance / 50));
    const at = {
      x: x + (Math.random() - 0.5) * distance * 0.5,
      y: Math.max(y, 0) + distance * (0.09 + Math.random() * 0.1),
      z: z + (Math.random() - 0.5) * distance * 0.4,
    };
    places[next]?.set(at.x, at.y, at.z, seconds);
    colour.setHSL(Math.random(), 1, 0.54);
    colours[next]?.set(colour.r, colour.g, colour.b, size);
    next = (next + 1) % shells;
    until = seconds + secondsToDie;
    onBurst(at, size);
  }

  return {
    sky,
    begin() {
      party.begin();
    },
    move(elapsed, seconds) {
      uniforms.seconds.value = seconds;
      sinceLooked += elapsed;
      if (sinceLooked > betweenLooks) {
        sinceLooked = 0;
        if (isNewYear(galicianTime(new Date()))) party.begin();
      }
      for (let up = party.move(elapsed); up > 0; up--) burst(seconds);
      sky.visible = seconds < until;
      return sky.visible;
    },
    paint({ night }) {
      uniforms.day.value = 1 - night;
    },
  };
}
