import { groundArea } from '@bpaz/map-data';
import { DataTexture, LinearFilter, type Texture, Vector4 } from 'three';

import { worldFile } from '../world-file.ts';
import type { Extension } from './extend-material.ts';
import type { Mood } from './moods.ts';
import { loadPicture } from './picture.ts';

const { west, east, north, south } = groundArea;
/** Until the picture arrives, everything is as dark as before. */
const nothing = new DataTexture(new Uint8Array(4), 1, 1);
nothing.needsUpdate = true;

const uniforms = {
  lamps: { value: nothing as Texture },
  lampArea: { value: new Vector4(west, north, east - west, south - north) },
  lampPower: { value: 0 },
};

/** The highest that the picture can say, as in `tools/world/src/light-streets.ts`. */
const tallest = 32;

/**
 * What lamps, windows and signs light around them at night. It is one picture seen from above, worked
 * out beforehand: on its left half the light, and on the right one up to what height. A thousand
 * lamps cost one reading, and by day not even that.
 */
export const streetLight: Extension = {
  name: 'street light',
  uniforms,
  shared: 'varying vec3 lampPlace;',
  vertexEnd: `{
    vec4 standing = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      standing = instanceMatrix * standing;
    #endif
    #ifdef USE_BATCHING
      standing = batchingMatrix * standing;
    #endif
    lampPlace = (modelMatrix * standing).xyz;
  }`,
  fragmentHead: 'uniform sampler2D lamps; uniform vec4 lampArea; uniform float lampPower;',
  fragmentGlow: `if (lampPower > 0.0) {
    vec2 spot = (lampPlace.xz - lampArea.xy) / lampArea.zw;
    if (all(greaterThan(spot, vec2(0.002))) && all(lessThan(spot, vec2(0.998)))) {
      // The picture is upside down for whoever counts from below
      vec3 given = texture2D(lamps, vec2(spot.x * 0.5, 1.0 - spot.y)).rgb;
      float top = texture2D(lamps, vec2(0.5 + spot.x * 0.5, 1.0 - spot.y)).r * ${tallest.toFixed(1)};
      // Over the lamps there is no light: roofs stay dark
      float under = 1.0 - smoothstep(top - 0.2, top + 2.4, lampPlace.y);
      // It comes from above: a street gets more than a wall, and shapes keep their volume
      float up = dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      float falls = 0.52 + 0.48 * max(up, 0.0);
      totalEmissiveRadiance += diffuseColor.rgb * given * given * under * falls * lampPower;
    }
  }`,
};

export async function loadStreetLight(): Promise<void> {
  const picture = await loadPicture(worldFile('lamps.avif'));
  picture.magFilter = LinearFilter;
  picture.minFilter = LinearFilter;
  picture.generateMipmaps = false;
  uniforms.lamps.value = picture;
}

export function paintStreetLight({ nightLights }: Mood): void {
  uniforms.lampPower.value = nightLights * 1.15;
}
