import { shoreArea } from '@bpaz/map-data';
import {
  Color,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  TextureLoader,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three';

import type { Mood } from './moods.ts';
import { reveal, spreadingColour } from './reveal.ts';
import { createWaves } from './waves.ts';

/** How far each spot of the sea is from land: 0 at the shore and 1 from six metres on. */
const shore = new TextureLoader().load('/world/shore.avif');
// Smaller copies of it would mix land and sea on the edge of the map
shore.generateMipmaps = false;
shore.minFilter = LinearFilter;

/** Flat water with waves drawn in the light. Moving real geometry would cost much more. */
export function createSea(isBuilding: boolean): {
  mesh: Mesh;
  /** The same water, for the rivers. */
  material: ShaderMaterial;
  paint(mood: Mood): void;
  move(seconds: number): void;
} {
  const uniforms = UniformsUtils.merge([
    UniformsLib.fog,
    {
      seconds: { value: 0 },
      deep: { value: new Color() },
      shine: { value: new Color() },
      foam: { value: new Color() },
      sun: { value: new Vector3() },
      shore: { value: null },
      waves: { value: null },
    },
  ]);
  // Added afterwards: `merge` makes copies, and a picture that is still travelling cannot be copied
  uniforms['shore'] = { value: shore };
  uniforms['waves'] = { value: createWaves() };
  Object.assign(uniforms, reveal.uniforms);
  const { west, east, north, south } = shoreArea;
  const material = new ShaderMaterial({
    uniforms,
    defines: {
      WEST: west.toFixed(1),
      EAST: east.toFixed(1),
      NORTH: north.toFixed(1),
      SOUTH: south.toFixed(1),
      ...(isBuilding ? { BUILDING: '' } : {}),
    },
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
    #ifdef BUILDING
    ${spreadingColour}
    #endif
    uniform float seconds; uniform vec3 deep; uniform vec3 shine; uniform vec3 foam;
    uniform vec3 sun; uniform sampler2D shore; uniform sampler2D waves; varying vec3 place;
    // The same waves at three sizes, each one turned and going its own way
    vec2 lean(vec2 p, float size, float turn, vec2 drift) {
      mat2 turned = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
      return (texture2D(waves, turned * p / size + drift * seconds).rg * 2.0 - 1.0) * turned;
    }
    void main() {
      vec3 eye = normalize(cameraPosition - place);
      float distance = length(cameraPosition - place);
      vec2 p = place.xz;
      vec2 swell = lean(p, 61.0, 0.4, vec2(0.004, 0.003));
      vec2 leaning = swell + lean(p, 19.0, 0.0, vec2(-0.013, -0.009))
        + lean(p, 7.3, 1.1, vec2(0.021, -0.028));
      float calm = exp(-distance * 0.0065);
      vec3 normal = normalize(vec3(leaning.x * 0.13 * calm, 1.0, leaning.y * 0.13 * calm));
      float rim = pow(1.0 - max(dot(normal, eye), 0.0), 4.0);
      float glint = pow(max(dot(normal, normalize(eye + sun)), 0.0), 260.0) * calm;
      vec3 colour = mix(deep, shine, clamp(rim * 0.75 + 0.1 * leaning.x * calm + 0.05 * swell.y, 0.0, 1.0)) + glint * 0.8;
      vec2 onMap = vec2((place.x - WEST) / (EAST - WEST), (SOUTH - place.z) / (SOUTH - NORTH));
      // Rivers run above the level of the sea, and they have no shore of their own
      bool river = place.y > 0.02;
      bool charted = !river && all(greaterThan(onMap, vec2(0.0))) && all(lessThan(onMap, vec2(1.0)));
      float land = charted ? texture2D(shore, onMap).r : 1.0;
      if (river) colour = mix(colour, foam, 0.12);
      // Over sand and stone the water is lighter, and where it ends it breaks
      colour = mix(colour, mix(colour, foam, 0.42), exp(-land * 7.0));
      float beat = land * 26.0 - seconds * 0.55 + 0.9 * sin(p.x * 0.8) + 0.9 * sin(p.y * 0.9);
      float broken = 0.5 + 0.5 * sin(p.x * 5.3 + sin(p.y * 4.1) * 1.7) * sin(p.y * 5.9 + p.x);
      float line = smoothstep(0.72, 1.0, sin(beat)) * exp(-land * 9.0) * broken;
      float edge = 1.0 - smoothstep(0.0, 0.045 + 0.02 * broken, land);
      colour = mix(colour, foam, clamp(line * 0.8 + edge * 0.75, 0.0, 0.9) * calm);
      gl_FragColor = vec4(colour, 1.0);
      #include <colorspace_fragment>
      #include <fog_fragment>
      #ifdef BUILDING
      if (revealClock < 90.0) {
        // Rivers get their colour with their valley, and the sea with the light
        vec4 painted = spread(gl_FragColor.rgb, vec3(place.x, river ? 1.0 : 0.0, place.z));
        gl_FragColor = vec4(painted.rgb * painted.a, painted.a);
      }
      #endif
    }`,
  });
  const mesh = new Mesh(new PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), material);
  mesh.renderOrder = 1;
  return {
    mesh,
    material,
    paint({ sea, seaShine, seaFoam, sun }) {
      material.uniforms['deep']?.value.set(sea);
      material.uniforms['shine']?.value.set(seaShine);
      material.uniforms['foam']?.value.set(seaFoam);
      material.uniforms['sun']?.value.fromArray(sun).normalize();
    },
    move(seconds) {
      const clock = material.uniforms['seconds'];
      if (clock) clock.value = seconds;
    },
  };
}
