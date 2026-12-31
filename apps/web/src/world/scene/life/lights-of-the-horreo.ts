import {
  AddEquation,
  Color,
  CustomBlending,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  ShaderMaterial,
  type Vector3,
} from 'three';

import {
  comingOnBetween,
  glowOf,
  horreoLights,
  lights,
} from '../../domain/life/lights-of-the-horreo.ts';
import { staysWithin } from '../camera/lookout.ts';
import type { Moving } from './moving.ts';

/** From farther than this a light is less than a dot. */
const tooFar = 90;
/** Of the ones that come on, one in so many says it. All of them would be a machine. */
const oneIn = 4;

/** Some numbers for each light. */
const forEach = (size: number, values: readonly number[]) =>
  new InstancedBufferAttribute(new Float32Array(values), size);

interface Options {
  readonly eye: () => Vector3;
  readonly isStill: boolean;
  /** One has come on, and says it. */
  readonly onLit: (at: typeof horreoLights) => void;
}

/** The lights of the hórreo: small ones of colours behind their glass, and a bit of their light round each one. */
export function createLightsOfTheHorreo({ eye, isStill, onLit }: Options): Moving {
  const shape = new InstancedBufferGeometry();
  const square = new PlaneGeometry(2, 2);
  shape.index = square.index;
  shape.setAttribute('position', square.getAttribute('position'));
  shape.instanceCount = lights.length;
  shape.setAttribute(
    'place',
    forEach(
      3,
      lights.flatMap(({ x, y, z }) => [x, y, z]),
    ),
  );
  shape.setAttribute(
    'looks',
    forEach(
      2,
      lights.flatMap(({ outwards }) => [outwards.x, outwards.z]),
    ),
  );
  shape.setAttribute(
    'ink',
    forEach(
      3,
      lights.flatMap(({ ink }) => new Color(ink).toArray()),
    ),
  );
  const glow = forEach(
    1,
    lights.map((_, index) => glowOf(index, 0)),
  );
  shape.setAttribute('glow', glow);
  const dark = { value: 0 };
  const mesh = new Mesh(
    shape,
    new ShaderMaterial({
      uniforms: { dark },
      transparent: true,
      depthWrite: false,
      // The glass covers what is behind it, and its light is added
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec3 place; attribute vec2 looks; attribute vec3 ink; attribute float glow;
        varying vec2 at; varying vec3 colour; varying float power;
        void main() {
          at = position.xy;
          colour = ink;
          power = glow;
          vec3 aside = vec3(looks.y, 0.0, -looks.x);
          vec3 seen = place + (aside * position.x + vec3(0.0, position.y, 0.0)) * 0.105;
          gl_Position = projectionMatrix * viewMatrix * vec4(seen, 1.0);
        }`,
      fragmentShader: `varying vec2 at; varying vec3 colour; varying float power; uniform float dark;
        void main() {
          // A small lamp, wider than high, with its corners rounded
          vec2 corner = max(abs(at) - vec2(0.17, 0.09), 0.0);
          float glass = 1.0 - smoothstep(0.07, 0.11, length(corner));
          float away = length(at * vec2(0.9, 1.1));
          float around = exp(-away * away * 7.0) * (1.0 - smoothstep(0.7, 1.0, away));
          vec3 lamp = mix(colour, vec3(1.0, 0.98, 0.92), power * 0.34 * (1.0 - smoothstep(0.0, 0.2, away)));
          vec3 light = lamp * power * glass + colour * power * power * around * mix(0.16, 0.6, dark);
          gl_FragColor = vec4(colour * 0.05 * glass + light, glass);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.name = 'lights-of-the-horreo';
  staysWithin(mesh, horreoLights, 2.4);
  let last: number | null = null;
  let lit = 0;
  const sayIt = () => {
    if (lit++ % oneIn === 0) onLit(horreoLights);
  };

  return {
    objects: [mesh],
    paint({ night }) {
      dark.value = night;
    },
    move(_, seconds) {
      mesh.visible = eye().distanceTo(horreoLights) < tooFar;
      if (isStill || !mesh.visible) return;
      for (let index = 0; index < lights.length; index++) glow.setX(index, glowOf(index, seconds));
      glow.needsUpdate = true;
      // As many as have come on since the last time. After a pause, none: they did it with nobody looking
      if (last !== null && seconds - last < 0.5) comingOnBetween(last, seconds, sayIt);
      last = seconds;
    },
  };
}
