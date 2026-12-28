import { placesOnMap } from '@bpaz/map-data';

import type { Extension } from './extend-material.ts';

/** Seconds since the map began. Whoever draws the map moves it on. */
export const bitClock = { value: 0 };

const { x, z } = placesOnMap.horreo.wide;

/**
 * The hórreo keeps open source, and between its boards there are bits: each light is a one or a zero, and
 * changes when it wants. They are seen by day too, and they change slowly: a wall that blinks hurts.
 */
export const bits: Extension = {
  name: 'bits',
  uniforms: { bitClock },
  fragmentHead: `uniform float bitClock;
    float dice(vec3 seed) { return fract(sin(dot(seed, vec3(12.98, 78.23, 37.72))) * 43758.5453); }`,
  fragmentGlow: `if (distance(lampPlace.xz, vec2(${x.toFixed(2)}, ${z.toFixed(2)})) < 3.4) {
    vec3 cell = floor(lampPlace * vec3(6.5, 9.0, 6.5));
    float own = dice(cell);
    float turn = bitClock * (0.35 + own * 0.5) + own * 17.0;
    float before = step(0.45, dice(cell + floor(turn)));
    float after = step(0.45, dice(cell + floor(turn) + 1.0));
    float isOn = mix(before, after, smoothstep(0.78, 1.0, fract(turn)));
    vec3 ink = max(totalEmissiveRadiance, diffuseColor.rgb * 0.85);
    totalEmissiveRadiance = ink * isOn;
    diffuseColor.rgb *= 0.25 + 0.75 * isOn;
  }`,
};
