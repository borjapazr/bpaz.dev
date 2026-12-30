import { InstancedMesh, PlaneGeometry, ShaderMaterial } from 'three';

import { roams } from '../camera/lookout.ts';

/** A dark spot under each thing that moves. The shadows of the map are not drawn again for them. */
export function createShade(count: number, length: number, width: number): InstancedMesh {
  const shade = new InstancedMesh(
    new PlaneGeometry(length, width).rotateX(-Math.PI / 2).translate(0, 0.012, 0),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
      vertexShader: `varying vec2 at; void main() {
        at = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
      fragmentShader: `varying vec2 at; void main() {
        gl_FragColor = vec4(0.02, 0.03, 0.06, 0.5 * (1.0 - smoothstep(0.35, 1.0, length(at * vec2(1.0, 1.05)))));
      }`,
    }),
    count,
  );
  return roams(shade);
}
