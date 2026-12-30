import { ConeGeometry, DoubleSide, Mesh, ShaderMaterial } from 'three';

import { lightOverPage } from './light-over-page.ts';
import type { Mood } from './moods.ts';

const lantern = { x: -54.6, y: 11.48, z: 8.9 } as const;
const length = 74;
const opening = 0.075;
/** Seconds that the light takes to go round. */
const turn = 17;

/** The light of the lighthouse, only at night: one beam that goes round, slowly. */
export function createBeam(): {
  readonly mesh: Mesh;
  paint(mood: Mood): void;
  /** `lamp` is how much of its light it gives: while the map is being built, none until it is lit. */
  move(seconds: number, lamp: number): void;
} {
  const uniforms = { power: { value: 0 } };
  let ofTheNight = 0;
  const mesh = new Mesh(
    new ConeGeometry(Math.tan(opening) * length, length, 40, 1, true)
      .translate(0, -length / 2, 0)
      .rotateX(-Math.PI / 2),
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      ...lightOverPage,
      vertexShader: `varying float along; varying vec3 face; varying vec3 eye;
      void main() {
        along = uv.y;
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        face = normalMatrix * normal;
        eye = -seen.xyz;
        gl_Position = projectionMatrix * seen;
      }`,
      // Thin at its edges and lost at its end, as light is in the air
      fragmentShader: `uniform float power; varying float along; varying vec3 face; varying vec3 eye;
      void main() {
        float inside = pow(abs(dot(normalize(face), normalize(eye))), 1.6);
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.58) * inside * pow(along, 2.6) * power, 1.0);
      }`,
    }),
  );
  mesh.position.set(lantern.x, lantern.y, lantern.z);
  mesh.rotation.order = 'YXZ';
  mesh.rotation.x = 0.03;
  mesh.renderOrder = 7;
  mesh.visible = false;
  return {
    mesh,
    paint({ night, rain }) {
      ofTheNight = night > 0.05 ? night * (0.34 + rain * 0.2) : 0;
    },
    move(seconds, lamp) {
      uniforms.power.value = ofTheNight * lamp;
      mesh.visible = uniforms.power.value > 0;
      mesh.rotation.y = (seconds / turn) * Math.PI * 2;
    },
  };
}
