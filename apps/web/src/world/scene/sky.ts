import {
  BackSide,
  Color,
  type IUniform,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';

import type { Mood } from './moods.ts';
import { noise, readNoise } from './noise.ts';
import { reveal, spreadingColour } from './reveal.ts';

/** The sky never moves with the map: it goes with the camera, so its edge is never seen. */
export interface Sky {
  readonly mesh: Mesh;
  paint(mood: Mood): void;
  /** The clouds go on, and the stars twinkle. */
  move(seconds: number): void;
  /** Only the colour of the hour, for a machine that cannot keep up. There is no way back. */
  simplify(): void;
}

/**
 * One dome with everything: the colour of the hour, high clouds, round ones that sit on the
 * horizon, the glow of the low sun, the stars and the moon with the phase of that night.
 */
export function createSky(isBuilding: boolean): Sky {
  const uniforms = {
    high: { value: new Color() },
    low: { value: new Color() },
    haze: { value: new Color() },
    cloudLight: { value: new Color() },
    cloudShade: { value: new Color() },
    glow: { value: new Color() },
    sun: { value: new Vector3() },
    moon: { value: new Vector3() },
    moonLight: { value: new Vector3() },
    night: { value: 0 },
    cloud: { value: 0 },
    rain: { value: 0 },
    seconds: { value: 0 },
    noise,
    ...reveal.uniforms,
  } satisfies Record<string, IUniform>;
  const material = new ShaderMaterial({
    uniforms,
    defines: isBuilding ? { BUILDING: '' } : {},
    side: BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 way; void main() {
      way = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
    fragmentShader: `varying vec3 way;
    uniform vec3 high; uniform vec3 low; uniform vec3 haze; uniform vec3 cloudLight; uniform vec3 cloudShade;
    uniform vec3 glow; uniform vec3 sun; uniform vec3 moon; uniform vec3 moonLight;
    uniform float night; uniform float cloud; uniform float rain; uniform float seconds;
    ${readNoise}
    #ifdef BUILDING
    ${spreadingColour}
    #endif

    float random(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    vec3 stars(vec3 to) {
      vec2 sheet = to.xz / (to.y + 0.35) * 46.0;
      vec2 cell = floor(sheet);
      float chance = random(cell);
      if (chance < 0.86) return vec3(0.0);
      vec2 spot = fract(sheet) - 0.5 - (vec2(random(cell + 3.1), random(cell + 7.7)) - 0.5) * 0.7;
      float size = mix(0.035, 0.085, pow(random(cell + 1.3), 5.0));
      float twinkle = 0.72 + 0.28 * sin(seconds * (1.0 + chance * 2.0) + chance * 60.0);
      return vec3(0.82, 0.89, 1.0) * smoothstep(size, 0.0, length(spot)) * twinkle;
    }

    // A disc lit from where the sun is, with its seas and some craters
    vec4 moonAt(vec3 to) {
      vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), moon));
      vec3 above = cross(moon, side);
      vec2 p = vec2(dot(to, side), dot(to, above)) / 0.021;
      float away = length(p);
      if (dot(to, moon) < 0.0 || away > 9.0) return vec4(0.0);
      float lit = 0.5 + 0.5 * moonLight.z;
      vec3 halo = vec3(0.5, 0.62, 0.85) * (exp(-away * 1.1) * 0.5 + exp(-away * 0.42) * 0.16) * lit;
      if (away > 1.0) return vec4(halo, 0.0);
      vec3 bulge = vec3(p, sqrt(max(0.0, 1.0 - away * away)));
      float seas = smoothstep(0.42, 0.6, clouds(p * 2.1 + vec2(3.1, 7.4), 0.0)) * 0.5;
      float grey = mix(0.98, 0.56, seas) * (0.88 + 0.2 * round_(p * 5.0));
      float day = smoothstep(-0.06, 0.22, dot(bulge, normalize(moonLight)));
      vec3 colour = vec3(1.0, 0.965, 0.88) * grey * day + vec3(0.09, 0.12, 0.19) * (1.0 - day);
      return vec4(colour, smoothstep(1.0, 0.94, away));
    }

    void main() {
      vec3 to = normalize(way);
      float height = max(to.y, 0.0);
      // The sea ends in the haze, and the sky starts from it: that is what hides the horizon
      vec3 colour = mix(mix(haze, low, smoothstep(0.0, 0.03, height)), high, smoothstep(0.0, 0.42, height));

      #ifndef PLAIN
      float veil = 0.0;
      {
        float shape = clouds(to.xz / (height + 0.16) * 3.4, seconds * 0.35);
        veil = smoothstep(mix(0.62, 0.3, cloud), mix(0.92, 0.7, cloud), shape) * smoothstep(0.0, 0.06, height);
        colour = mix(colour, mix(cloudLight, cloudShade, shape * 0.6), veil * mix(0.55, 0.86, cloud) * (1.0 - rain * 0.3));
      }
      if (night > 0.01) {
        float clear = night * (1.0 - veil * 0.9) * (1.0 - cloud * 0.6) * smoothstep(0.0, 0.12, height);
        colour += stars(to) * clear;
        float band = exp(-pow(dot(to, normalize(vec3(0.62, 0.5, 0.52))) * 3.1, 2.0));
        colour += vec3(0.1, 0.12, 0.2) * clouds(to.xz / (height + 0.3) * 5.0, 2.0) * band * clear;
        vec4 disc = moonAt(to);
        float seen = night * (1.0 - smoothstep(0.75, 1.0, cloud)) * smoothstep(0.0, 0.022, height);
        colour = mix(colour, disc.rgb, disc.a * seen) + disc.rgb * (1.0 - disc.a) * seen;
      }

      // Round clouds that sit on the horizon: light above and shade below. What is seen of the
      // sky from the general view is mostly them
      {
        // Round the horizon as on a drum: a whole turn is a whole number of times the picture
        float turn = atan(to.x, -to.z) * 5.093;
        float big = cloudAt(vec2(turn + seconds * 0.006, 2.0));
        float middle = cloudAt(vec2(turn * 4.0 + seconds * 0.01, height * 52.0));
        float small = cloudAt(vec2(turn * 13.0, height * 165.0 + seconds * 0.02));
        float top = (0.014 + 0.125 * pow(clamp(big * 1.9 - 0.45, 0.0, 1.0), 1.4)) * mix(1.0, 1.4, cloud);
        float inside = top * (0.62 + 0.56 * middle + 0.22 * small) - height;
        float shown = smoothstep(-0.004, 0.009, inside) * smoothstep(0.0, 0.006, height);
        // On a clear night they leave a gap for the moon
        float gap = night * (1.0 - smoothstep(0.35, 0.7, cloud)) * (1.0 - smoothstep(0.026, 0.085, length(to - moon)));
        shown *= 1.0 - gap * 0.94;
        float lit = clamp(height / max(top, 0.01) * 0.75 + (middle - 0.5) * 0.8 + (small - 0.5) * 0.42, 0.0, 1.0);
        vec3 body = mix(mix(cloudShade, low, 0.4), cloudLight, smoothstep(0.12, 0.85, lit));
        colour = mix(colour, mix(body, haze, smoothstep(0.02, 0.0, height) * 0.6 + rain * 0.4), shown * mix(0.94, 0.7, rain));
      }

      float near = max(dot(to, sun), 0.0);
      colour += (pow(near, 900.0) * 3.0 + pow(near, 150.0) * 0.6 + pow(near, 12.0) * 0.34) * glow * (1.0 - cloud * 0.6);
      #endif
      gl_FragColor = vec4(colour, 1.0);
      #include <colorspace_fragment>
      // As far as the sea that touches it, so both light up at once
      #ifdef BUILDING
        if (revealClock < 90.0) gl_FragColor *= litBy(lighthouse + vec2(1200.0, 0.0));
      #endif
    }`,
  });
  const mesh = new Mesh(new SphereGeometry(1400, 48, 24), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return {
    mesh,
    paint(mood) {
      uniforms.high.value.copy(mood.skyHigh);
      uniforms.low.value.copy(mood.skyLow);
      uniforms.haze.value.copy(mood.haze);
      uniforms.cloudLight.value.copy(mood.cloudLight);
      uniforms.cloudShade.value.copy(mood.cloudShade);
      uniforms.glow.value.copy(mood.glow);
      uniforms.sun.value.copy(mood.sunInSky);
      uniforms.moon.value.copy(mood.moon);
      uniforms.moonLight.value.copy(mood.moonLight);
      uniforms.night.value = mood.night;
      uniforms.cloud.value = mood.cloud;
      uniforms.rain.value = mood.rain;
    },
    move(seconds) {
      uniforms.seconds.value = seconds;
    },
    simplify() {
      material.defines['PLAIN'] = '';
      material.needsUpdate = true;
    },
  };
}
