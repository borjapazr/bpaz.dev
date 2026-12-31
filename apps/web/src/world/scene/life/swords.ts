import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';

import { blade } from '../../domain/life/duel.ts';
import { staysWithin } from '../camera/lookout.ts';
import { shapeOf } from './moving.ts';

/** A sword of light: a white heart, and a glow that always looks at whoever looks at it. */
export function createSword(
  file: Group,
  colour: string,
): { readonly group: Group; readonly power: { value: number } } {
  const group = new Group();
  const metal = new MeshLambertMaterial({ vertexColors: true });
  const hilt = new Mesh(shapeOf(file, 'move_hilt'), metal);
  const heart = new Mesh(
    new CylinderGeometry(0.0125, 0.0145, blade.long, 8).translate(
      0,
      blade.from + blade.long / 2,
      0,
    ),
    new MeshBasicMaterial({ color: new Color(colour).lerp(new Color('#fff'), 0.78) }),
  );
  const power = { value: 1 };
  const glow = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      uniforms: { tint: { value: new Color(colour) }, power },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      vertexShader: `varying vec2 at; varying float reach;
        void main() {
          // From the hilt to the tip, and wide towards the sides of the screen
          vec4 foot = modelViewMatrix * vec4(0.0, ${blade.from.toFixed(3)}, 0.0, 1.0);
          vec4 tip = modelViewMatrix * vec4(0.0, ${(blade.from + blade.long).toFixed(3)}, 0.0, 1.0);
          vec2 along = normalize(tip.xy - foot.xy + vec2(1e-5, 0.0));
          float wide = 0.2;
          vec4 seen = mix(foot, tip, uv.y);
          seen.xy += along * (uv.y - 0.5) * wide * 1.6 + vec2(-along.y, along.x) * (uv.x - 0.5) * 2.0 * wide;
          float whole = length(tip.xy - foot.xy) + wide * 1.6;
          reach = whole / wide * 0.5 - 0.8;
          at = vec2((uv.x - 0.5) * 2.0, (uv.y - 0.5) * whole / wide);
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: `uniform vec3 tint; uniform float power; varying vec2 at; varying float reach;
        void main() {
          // All along the blade it is as far as its nearest point
          float far = length(vec2(at.x, max(0.0, abs(at.y) - reach)));
          float light = exp(-far * 5.6) * 0.95 + exp(-far * 15.0) * 1.3;
          gl_FragColor = vec4(tint * light * power * (1.0 - smoothstep(0.7, 1.0, far)), 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  staysWithin(glow, { x: 0, y: blade.from + blade.long / 2, z: 0 }, blade.long);
  group.add(hilt, heart, glow);
  return { group, power };
}

/** A soft spot of light: on the ground under the swords, and where they meet. */
export function createSpot(size: number, isFlat: boolean) {
  const shape = new PlaneGeometry(size, size);
  if (isFlat) shape.rotateX(-Math.PI / 2);
  const uniforms = { tint: { value: new Color('#fff') }, power: { value: 0 } };
  const mesh = new Mesh(
    shape,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      polygonOffset: isFlat,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
      vertexShader: isFlat
        ? `varying vec2 at; void main() {
            at = uv * 2.0 - 1.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`
        : `varying vec2 at; void main() {
            at = uv * 2.0 - 1.0;
            vec4 seen = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
            seen.xy += position.xy;
            gl_Position = projectionMatrix * seen;
          }`,
      fragmentShader: isFlat
        ? `uniform vec3 tint; uniform float power; varying vec2 at; void main() {
            float far = length(at);
            gl_FragColor = vec4(tint * power * exp(-far * far * 5.0) * (1.0 - smoothstep(0.6, 1.0, far)), 1.0);
            #include <colorspace_fragment>
          }`
        : `uniform vec3 tint; uniform float power; varying vec2 at; void main() {
            float far = length(at);
            float rays = pow(abs(cos(atan(at.y, at.x) * 4.0)), 18.0) * exp(-far * 3.5) * 0.8;
            float light = exp(-far * 9.0) * 1.6 + rays;
            gl_FragColor = vec4(tint * light * power * (1.0 - smoothstep(0.5, 1.0, far)), 1.0);
            #include <colorspace_fragment>
          }`,
    }),
  );
  mesh.visible = false;
  return { mesh, uniforms };
}
