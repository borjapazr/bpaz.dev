import { shoreArea } from '@bpaz/map-data';
import {
  Color,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three';

import { arrivingPicture } from '../land/arriving-picture.ts';
import { reveal, spreadingColour } from '../materials/reveal.ts';
import type { Mood } from './moods.ts';
import { createRiverWater } from './rivers.ts';
import { createWaves } from './waves.ts';

/** How far each spot of the sea is from land: 0 at the shore and 1 from six metres on. Until it is known, it is open sea. */
const shore = arrivingPicture('shore.avif', 255, (picture) => {
  // Smaller copies of it would mix land and sea on the edge of the map
  picture.generateMipmaps = false;
  picture.minFilter = LinearFilter;
});

/** Flat water with waves drawn in the light. Moving real geometry would cost much more. */
export function createSea(isBuilding: boolean): {
  mesh: Mesh;
  /** Another water with the same light, for the rivers. */
  rivers: ShaderMaterial;
  paint(mood: Mood): void;
  /** Lightning, from 0 to 1. */
  flare(power: number): void;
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
      sunShown: { value: 0 },
      evening: { value: 0 },
      storm: { value: 0 },
      flash: { value: 0 },
      shore: { value: null },
      waves: { value: null },
    },
  ]);
  // Added afterwards: `merge` makes copies, and a picture that is still travelling cannot be copied
  uniforms['shore'] = shore.uniform;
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
    uniform vec3 sun; uniform float sunShown; uniform float evening; uniform float storm; uniform float flash; uniform sampler2D shore; uniform sampler2D waves; varying vec3 place;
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
      float rough = (0.13 + storm * 0.2) * calm;
      vec3 normal = normalize(vec3(leaning.x * rough, 1.0, leaning.y * rough));
      float rim = pow(1.0 - max(dot(normal, eye), 0.0), 4.0);
      float glint = pow(max(dot(normal, normalize(eye + sun)), 0.0), 260.0) * calm;
      vec3 colour = mix(deep, shine, clamp(rim * 0.75 + 0.1 * leaning.x * calm + 0.05 * swell.y, 0.0, 1.0)) + glint * 0.8;
      if (storm > 0.0) {
        // Under a storm the wind breaks the top of the big waves, and the holes between them are darker
        colour *= 1.0 + storm * 0.3 * (swell.x + swell.y) * exp(-distance * 0.003);
        float torn = 0.5 + 0.5 * texture2D(waves, p / 3.1 + seconds * 0.05).r;
        float caps = smoothstep(0.62, 1.15, swell.x * 0.9 + leaning.y * 0.45) * smoothstep(0.55, 0.85, torn);
        colour = mix(colour, foam, caps * storm * 0.62 * exp(-distance * 0.0045));
      }
      // The road of light that goes to the sun: narrow at the horizon, wider and in pieces as it comes nearer
      if (sunShown > 0.01) {
        vec2 ahead = -eye.xz / max(length(eye.xz), 0.0001);
        vec2 there = normalize(sun.xz);
        float aside = atan(ahead.x * there.y - ahead.y * there.x, dot(ahead, there));
        float down = max(eye.y, 0.0);
        float wide = 0.02 + down * 0.34;
        float road = exp(-pow(abs(aside / wide), 2.0)) * exp(-down * mix(5.5, 3.6, evening));
        // Each wave gives back its own bit. Far away they are too many to be told apart
        float bits = 0.5 + 0.5 * leaning.x + 0.45 * leaning.y;
        float broken = mix(smoothstep(0.5, 0.95, bits), 0.42 + 0.3 * bits, (1.0 - smoothstep(0.03, 0.16, down)));
        colour += mix(vec3(1.0, 0.93, 0.78), vec3(1.0, 0.56, 0.25), evening) * road * broken * sunShown * mix(0.5, 0.75, evening);
      }
      vec2 onMap = vec2((place.x - WEST) / (EAST - WEST), (SOUTH - place.z) / (SOUTH - NORTH));
      bool charted = all(greaterThan(onMap, vec2(0.0))) && all(lessThan(onMap, vec2(1.0)));
      float land = charted ? texture2D(shore, onMap).r : 1.0;
      // Over sand and stone the water is lighter, and where it ends it breaks
      colour = mix(colour, mix(colour, foam, 0.42), exp(-land * 7.0));
      float beat = land * 26.0 - seconds * 0.55 + 0.9 * sin(p.x * 0.8) + 0.9 * sin(p.y * 0.9);
      float broken = 0.5 + 0.5 * sin(p.x * 5.3 + sin(p.y * 4.1) * 1.7) * sin(p.y * 5.9 + p.x);
      float line = smoothstep(0.72 - storm * 0.3, 1.0, sin(beat)) * exp(-land * (9.0 - storm * 4.5)) * broken;
      float edge = 1.0 - smoothstep(0.0, 0.045 + storm * 0.05 + 0.02 * broken, land);
      colour = mix(colour, foam, clamp(line * 0.8 + edge * 0.75, 0.0, 0.9) * calm);
      colour += vec3(0.55, 0.64, 0.92) * flash * (0.12 + rim * 0.5);
      gl_FragColor = vec4(colour, 1.0);
      #include <colorspace_fragment>
      #include <fog_fragment>
      #ifdef BUILDING
      if (revealClock < 90.0) {
        // The sea gets its colour with the light
        vec4 painted = spread(gl_FragColor.rgb, vec3(place.x, 0.0, place.z));
        gl_FragColor = vec4(painted.rgb * painted.a, painted.a);
      }
      #endif
    }`,
  });
  const mesh = new Mesh(new PlaneGeometry(5600, 5600).rotateX(-Math.PI / 2), material);
  mesh.renderOrder = 1;
  /** How fast the waves go, and when they were moved. */
  let hurry = 1;
  let before = 0;
  return {
    mesh,
    rivers: createRiverWater(material, isBuilding),
    paint({ sea, seaShine, seaFoam, sunInSky, sunShown, evening, storm }) {
      hurry = 1 + storm * 1.4;
      const rough = material.uniforms['storm'];
      if (rough) rough.value = storm;
      material.uniforms['deep']?.value.copy(sea);
      material.uniforms['shine']?.value.copy(seaShine);
      material.uniforms['foam']?.value.copy(seaFoam);
      material.uniforms['sun']?.value.copy(sunInSky);
      const { sunShown: shown, evening: late } = material.uniforms;
      if (shown) shown.value = sunShown;
      if (late) late.value = evening;
    },
    flare(power) {
      const flash = material.uniforms['flash'];
      if (flash) flash.value = power;
    },
    move(seconds) {
      // With its own clock: if the hour went faster, the whole sea would jump when the wind changes
      const clock = material.uniforms['seconds'];
      if (clock) clock.value += Math.max(0, Math.min(0.2, seconds - before)) * hurry;
      before = seconds;
    },
  };
}
