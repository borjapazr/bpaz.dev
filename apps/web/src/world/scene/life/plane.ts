import {
  AdditiveBlending,
  type Group,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';

import { planeAt } from '../../domain/life/plane.ts';
import { type Moving, shapeOf } from './moving.ts';

const size = 1.15;

/** The trail that it leaves, and its lamps: one of each colour at the ends of its wings, and the white one. */
function createTrail() {
  const uniforms = { seen: { value: 0 } };
  const shape = new PlaneGeometry(0.5, 26).rotateX(-Math.PI / 2).translate(0, 0, -14.6);
  const mesh = new Mesh(
    shape,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: 2,
      vertexShader: `varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float seen; varying vec2 at; void main() {
        float two = exp(-pow(abs((abs(at.x - 0.5) - 0.2) * 9.0), 2.0));
        float fades = pow(1.0 - at.y, 0.6) * (1.0 - smoothstep(0.8, 1.0, at.y));
        gl_FragColor = vec4(vec3(1.0), two * (1.0 - fades) * smoothstep(0.0, 0.5, at.y) * 0.5 * seen);
      }`,
    }),
  );
  return { mesh, uniforms };
}

function createLamp(colour: string, place: readonly [number, number, number]) {
  const uniforms = { power: { value: 0 } };
  const mesh = new Mesh(
    new PlaneGeometry(1.1, 1.1),
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `varying vec2 at; void main() {
        at = uv * 2.0 - 1.0;
        vec4 seen = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        // From far it is still a point of light
        seen.xy += position.xy * max(1.0, -seen.z * 0.012);
        gl_Position = projectionMatrix * seen;
      }`,
      fragmentShader: `uniform float power; varying vec2 at; void main() {
        float away = length(at);
        gl_FragColor = vec4(vec3(${colour}) * (exp(-away * away * 26.0) + exp(-away * 7.0) * 0.35) * power, 1.0);
      }`,
    }),
  );
  mesh.position.set(...place);
  return { mesh, uniforms };
}

/** A plane, now and then, from one side of the country to the other. */
export function createPlane(file: Group): Moving {
  const skin = new MeshLambertMaterial({ vertexColors: true, transparent: true });
  const plane = new Mesh(shapeOf(file, 'move_plane'), skin);
  plane.name = 'plane';
  plane.scale.setScalar(size);
  plane.rotation.order = 'YXZ';
  plane.visible = false;
  const trail = createTrail();
  const [port, starboard, belly] = [
    createLamp('1.0, 0.12, 0.08', [1.78, 0.1, -0.6]),
    createLamp('0.1, 1.0, 0.3', [-1.78, 0.1, -0.6]),
    createLamp('1.0, 1.0, 1.0', [0, -0.24, 0]),
  ];
  plane.add(trail.mesh, port.mesh, starboard.mesh, belly.mesh);
  let night = 0;
  let cloud = 0;
  return {
    objects: [plane],
    paint(mood) {
      ({ night, cloud } = mood);
    },
    move(_, seconds) {
      const now = planeAt(seconds);
      plane.visible = now !== null;
      if (!now) return;
      plane.position.set(now.x, now.y, now.z);
      plane.rotation.set(-now.climb, now.turn, now.bank);
      skin.opacity = now.seen;
      trail.uniforms.seen.value = now.seen * (1 - night * 0.8) * (1 - cloud * 0.6);
      for (const { uniforms } of [port, starboard]) uniforms.power.value = night * now.seen;
      belly.uniforms.power.value = now.seen * now.strobe * (0.25 + night * 0.75);
    },
  };
}
