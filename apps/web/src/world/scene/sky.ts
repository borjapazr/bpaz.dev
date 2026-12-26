import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry } from 'three';

import type { Mood } from './moods.ts';

/** A dome with the colour of the hour. It goes with the camera, so its edge is never seen. */
export function createSky(): { mesh: Mesh; paint(mood: Mood): void } {
  const uniforms = { high: { value: new Color() }, low: { value: new Color() } };
  const material = new ShaderMaterial({
    uniforms,
    side: BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying float height; void main() {
      height = normalize(position).y;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
    fragmentShader: `uniform vec3 high; uniform vec3 low; varying float height; void main() {
      gl_FragColor = vec4(mix(low, high, smoothstep(0.0, 0.42, height)), 1.0);
      #include <colorspace_fragment>
    }`,
  });
  const mesh = new Mesh(new SphereGeometry(1400, 24, 14), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return {
    mesh,
    paint({ skyHigh, skyLow }) {
      uniforms.high.value.set(skyHigh);
      uniforms.low.value.set(skyLow);
    },
  };
}
