import {
  BackSide,
  Color,
  type IUniform,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';

import { noise, readNoise } from '../materials/noise.ts';
import { reveal, spreadingColour } from '../materials/reveal.ts';
import type { Mood } from './moods.ts';

/** The sky never moves with the map: it goes with the camera, so its edge is never seen. */
export interface Sky {
  readonly mesh: Mesh;
  paint(mood: Mood): void;
  /** Lightning: the clouds light up from inside, and most of all where it falls. */
  flare(at: Vector3, power: number): void;
  /** The clouds go on, and the stars twinkle. */
  move(seconds: number): void;
  /** Only the colour of the hour, for a machine that cannot keep up. There is no way back. */
  simplify(): void;
}

/**
 * One dome with everything: the colour of the hour, high clouds, round ones that sit on the
 * horizon, the sun and its glow when it is low, the stars and the moon with the phase of that night.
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
    sunShown: { value: 0 },
    evening: { value: 0 },
    cloud: { value: 0 },
    rain: { value: 0 },
    flash: { value: 0 },
    flashAt: { value: new Vector3() },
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
    uniform float sunShown; uniform float evening; uniform float night; uniform float cloud; uniform float rain; uniform float seconds;
    uniform float flash; uniform vec3 flashAt;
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
      return vec3(0.82, 0.89, 1.0) * (1.0 - smoothstep(0.0, size, length(spot))) * twinkle;
    }

    // How much of a sea there is here: a stain with an uneven shore
    float sea_(vec2 p, vec2 middle, float size, float shore) {
      return (1.0 - smoothstep(0.72, 1.18, length(p - middle) / size + shore));
    }

    // Craters of one size, scattered: how the ground leans in xy, and how pale their dust is in z
    vec3 craters(vec2 p, float cells, float chance) {
      vec2 at = p * cells;
      vec2 cell = floor(at);
      vec3 all = vec3(0.0);
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 one = cell + vec2(i, j);
        float luck = random(one + cells);
        if (luck > chance) continue;
        vec2 from = at - one - 0.5 - (vec2(random(one + 5.2), random(one + 9.1)) - 0.5) * 0.7;
        float size = mix(0.14, 0.44, pow(random(one + 2.7), 2.0));
        float far = length(from) / size;
        if (far > 1.7) continue;
        // Down inside, and a rim that goes up at its edge
        float slope = smoothstep(0.35, 0.9, far) * (1.0 - smoothstep(0.94, 1.02, far)) - 0.55 * smoothstep(0.96, 1.08, far) * (1.0 - smoothstep(1.08, 1.5, far));
        all.xy -= normalize(from + 0.0001) * slope;
        all.z += ((1.0 - smoothstep(0.9, 1.7, far)) * 0.5 - (1.0 - smoothstep(0.5, 0.9, far)) * 0.42) * luck / chance;
      }
      return all;
    }

    // The side of the moon that everybody knows: its seas where they are, Tycho with its rays, and a light
    // that comes from where the sun is and makes every rim stand out near the shadow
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
      // East is on the right, as it is seen from here
      vec2 q = vec2(-p.x, p.y);
      float shore = (clouds(q * 4.3 + vec2(3.1, 7.4), 0.0) - 0.5) * 1.5;
      float seas = sea_(q, vec2(-0.26, 0.5), 0.33, shore);
      seas = max(seas, sea_(q, vec2(0.26, 0.46), 0.21, shore));
      seas = max(seas, sea_(q, vec2(0.45, 0.17), 0.26, shore));
      seas = max(seas, sea_(q, vec2(0.79, 0.29), 0.12, shore * 0.5));
      seas = max(seas, sea_(q, vec2(0.71, -0.07), 0.17, shore));
      seas = max(seas, sea_(q, vec2(0.54, -0.27), 0.11, shore));
      seas = max(seas, sea_(q, vec2(-0.62, 0.2), 0.36, shore));
      seas = max(seas, sea_(q, vec2(-0.6, -0.38), 0.14, shore * 0.6));
      seas = max(seas, sea_(q, vec2(-0.22, -0.32), 0.25, shore));
      seas *= 0.8 + 0.3 * clouds(q * 7.0 + 2.0, 0.0);
      // Near the edge everything is seen from the side
      vec2 ground = q * (1.0 + 0.22 * dot(q, q));
      vec3 big = craters(ground + 0.37, 5.0, 0.5);
      vec3 small = craters(ground * mat2(0.8, -0.6, 0.6, 0.8) + 1.7, 12.0, 0.6);
      vec3 rims = big * vec3(0.55, 0.55, 0.16) + small * vec3(0.36, 0.36, 0.1);
      rims *= mix(1.0, 0.3, seas);
      // Tycho, Copernicus and Kepler, with the dust that they threw
      vec2 tycho = q - vec2(-0.13, -0.68);
      float turn = atan(tycho.y, tycho.x);
      float ray = pow(0.5 + 0.5 * sin(turn * 9.0 + sin(turn * 4.0) * 2.2), 5.0) * (1.0 - smoothstep(0.05, 1.35, length(tycho)));
      float dust = ray * 0.2 + exp(-length(tycho) * 14.0) * 0.4;
      dust += exp(-length(q - vec2(-0.33, 0.17)) * 13.0) * 0.42 + exp(-length(q - vec2(-0.6, 0.14)) * 17.0) * 0.32;
      float grey = mix(0.93, 0.5, clamp(seas, 0.0, 1.0)) * (0.9 + 0.16 * clouds(q * 9.0, 0.0)) + rims.z + dust * 0.5;
      vec3 leaning = normalize(bulge + vec3(-rims.x, rims.y, 0.0));
      float day = smoothstep(-0.05, 0.2, dot(bulge, normalize(moonLight)));
      // With the sun behind whoever looks there are no shadows. On the border of the night they are long
      grey *= clamp(1.0 + (dot(leaning, normalize(moonLight)) - dot(bulge, normalize(moonLight))) * 0.95, 0.35, 1.3);
      grey *= 0.86 + 0.14 * bulge.z;
      vec3 colour = vec3(1.0, 0.965, 0.88) * grey * day + vec3(0.09, 0.12, 0.19) * (1.0 - day);
      return vec4(colour, (1.0 - smoothstep(0.94, 1.0, away)));
    }

    // How much light there is towards the sun. It has no edge: a middle that dazzles, and air that is lit less and
    // less around it. In the evening there is so much air in between that one can look at it, and then it is round
    vec3 sunlight(vec3 to) {
      float away = length(to - sun);
      vec3 near = mix(vec3(1.0, 0.93, 0.78), vec3(1.0, 0.6, 0.24), evening);
      vec3 far = mix(vec3(1.0, 0.84, 0.58), vec3(1.0, 0.36, 0.12), evening);
      float size = mix(0.0095, 0.0165, evening);
      float body = (1.0 - smoothstep(size * mix(0.35, 0.82, evening), size * mix(1.7, 1.12, evening), away));
      vec3 light = near * (exp(-away / 0.011) * mix(0.75, 0.3, evening) + exp(-away / 0.036) * mix(0.42, 0.3, evening));
      light += far * (exp(-away / 0.11) * 0.2 + exp(-away / 0.34) * mix(0.05, 0.13, evening));
      return light + mix(vec3(1.0, 0.985, 0.93), vec3(1.0, 0.74, 0.36), evening) * body;
    }
    // Light over light: it gets near to white, and never goes over it
    vec3 brighten(vec3 colour, vec3 light) { return 1.0 - (1.0 - min(colour, 1.0)) * exp(-light * 1.25); }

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
      vec3 shine = sunShown > 0.01 ? sunlight(to) * sunShown : vec3(0.0);
      // White on white is not seen: the air round it is warmer, and that is what the eye notices at noon
      float warmth = exp(-length(to - sun) / 0.075) * sunShown;
      colour *= mix(vec3(1.0), vec3(1.02, 0.93, 0.74), warmth * 0.62);
      // A thin cloud over it does not hide it: it lights up, and spreads its light
      colour = brighten(colour, shine * (1.0 - veil * 0.45));
      if (night > 0.01) {
        float clear = night * (1.0 - veil * 0.9) * (1.0 - cloud * 0.6) * smoothstep(0.0, 0.12, height);
        colour += stars(to) * clear;
        float band = exp(-pow(abs(dot(to, normalize(vec3(0.62, 0.5, 0.52))) * 3.1), 2.0));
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
        // By day too, for the sun, although one of them always wants to touch it
        shown *= 1.0 - 0.8 * sunShown * (1.0 - smoothstep(0.02, 0.1, length(to - sun)));
        float lit = clamp(height / max(top, 0.01) * 0.75 + (middle - 0.5) * 0.8 + (small - 0.5) * 0.42, 0.0, 1.0);
        vec3 body = mix(mix(cloudShade, low, 0.4), cloudLight, smoothstep(0.12, 0.85, lit));
        // What is between the sun and whoever looks is lit from behind, and most of all at its edges
        body = brighten(body * mix(vec3(1.0), vec3(1.02, 0.94, 0.78), warmth * 0.5), shine * mix(0.95, 0.4, shown));
        colour = mix(colour, mix(body, haze, (1.0 - smoothstep(0.0, 0.02, height)) * 0.6 + rain * 0.4), shown * mix(0.94, 0.7, rain));
      }

      if (flash > 0.0) {
        // Along the horizon more than up: it is behind the clouds, and they are a blanket
        vec3 off = to - flashAt;
        off.y *= 0.7;
        float round_ = exp(-length(off) * 2.4);
        colour += vec3(0.6, 0.68, 0.98) * flash * (round_ * (0.35 + veil * 0.75) + 0.05) * mix(1.0, 0.74, night);
      }
      float near = max(dot(to, sun), 0.0);
      colour += pow(near, 12.0) * 0.26 * evening * glow * (1.0 - cloud * 0.6);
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
      uniforms.sunShown.value = mood.sunShown;
      uniforms.evening.value = mood.evening;
      uniforms.cloud.value = mood.cloud;
      uniforms.rain.value = mood.rain;
    },
    flare({ x, z }, power) {
      uniforms.flash.value = power;
      const { position } = mesh;
      uniforms.flashAt.value.set(x - position.x, 60, z - position.z).normalize();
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
