import {
  Color,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three';

import type { Mood } from './moods.ts';

/** Flat water with waves drawn in the light. Moving real geometry would cost much more. */
export function createSea(): {
  mesh: Mesh;
  paint(mood: Mood): void;
  move(seconds: number): void;
} {
  const uniforms = UniformsUtils.merge([
    UniformsLib.fog,
    {
      seconds: { value: 0 },
      deep: { value: new Color() },
      shine: { value: new Color() },
      sun: { value: new Vector3() },
    },
  ]);
  const material = new ShaderMaterial({
    uniforms,
    fog: true,
    vertexShader: `#include <fog_pars_vertex>
    varying vec3 place; void main() {
      vec4 world = modelMatrix * vec4(position, 1.0);
      place = world.xyz;
      vec4 mvPosition = viewMatrix * world;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader: `#include <fog_pars_fragment>
    uniform float seconds; uniform vec3 deep; uniform vec3 shine; uniform vec3 sun; varying vec3 place;
    vec2 slope(vec2 p, vec2 way, float size, float speed) {
      return way * cos(dot(p, way) * size + seconds * speed);
    }
    void main() {
      vec3 eye = normalize(cameraPosition - place);
      float distance = length(cameraPosition - place);
      vec2 p = place.xz + 0.6 * vec2(sin(place.z * 0.21), sin(place.x * 0.17));
      vec2 waves = slope(p, vec2(0.80, 0.60), 0.9, 1.1) + slope(p, vec2(-0.40, 0.92), 1.7, 1.5)
        + slope(p, vec2(0.96, -0.28), 2.9, 2.1) + slope(p, vec2(-0.70, -0.71), 4.7, 2.6);
      float calm = exp(-distance * 0.0065);
      vec3 normal = normalize(vec3(waves.x * 0.07 * calm, 1.0, waves.y * 0.07 * calm));
      float rim = pow(1.0 - max(dot(normal, eye), 0.0), 4.0);
      float glint = pow(max(dot(normal, normalize(eye + sun)), 0.0), 260.0) * calm;
      vec3 colour = mix(deep, shine, clamp(rim * 0.75 + 0.06 * waves.x * calm, 0.0, 1.0)) + glint * 0.8;
      gl_FragColor = vec4(colour, 1.0);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
  });
  const mesh = new Mesh(new PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), material);
  mesh.renderOrder = 1;
  return {
    mesh,
    paint({ sea, seaShine, sun }) {
      material.uniforms['deep']?.value.set(sea);
      material.uniforms['shine']?.value.set(seaShine);
      material.uniforms['sun']?.value.fromArray(sun).normalize();
    },
    move(seconds) {
      const clock = material.uniforms['seconds'];
      if (clock) clock.value = seconds;
    },
  };
}
