import {
  Color,
  DataTexture,
  HalfFloatType,
  LinearFilter,
  type IUniform,
  RGFormat,
  Vector2,
  Vector4,
} from 'three';

import { builders } from '../domain/entrance/builders.ts';
import { mapped, type TimeMap } from '../domain/entrance/time-map.ts';
import { landingSeconds } from '../domain/entrance/timeline.ts';
import type { Extension } from './extend-material.ts';

/** Times and heights travel in small integers: this is the largest one, in seconds or metres. */
export const landingScale = 80;

/** With the clock here the world is whole, and none of this costs anything. */
export const finished = 99;

/**
 * What every material needs to be built in front of somebody. All of them share the same values,
 * so moving the clock moves the whole map.
 */
const uniforms = {
  revealClock: { value: finished },
  lightReach: { value: 0 },
  lighthouse: { value: new Vector2(-54.6, 8.9) },
  timeMap: { value: new DataTexture() },
  timeArea: { value: new Vector4(mapped.west, mapped.north, mapped.width, mapped.depth) },
  builderColours: { value: builders.map(({ colour }) => new Color(colour)) },
} satisfies Record<string, IUniform>;

export const reveal = {
  uniforms,
  set(clock: number, lightReach: number): void {
    uniforms.revealClock.value = clock;
    uniforms.lightReach.value = lightReach;
  },
  read({ cells, width, depth }: TimeMap): void {
    const packed = new Uint16Array(cells.length);
    for (let index = 0; index < cells.length; index++) packed[index] = toHalf(cells[index] ?? 0);
    const texture = new DataTexture(packed, width, depth, RGFormat, HalfFloatType);
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearFilter;
    texture.needsUpdate = true;
    uniforms.timeMap.value.dispose();
    uniforms.timeMap.value = texture;
  },
  dispose(): void {
    uniforms.timeMap.value.dispose();
  },
};

/** Small positive numbers in half the bits: hours of the map and indexes of builders. */
function toHalf(value: number): number {
  if (value < 2 ** -14) return Math.round(value * 2 ** 24);
  const power = Math.floor(Math.log2(value));
  return ((power + 15) << 10) | Math.min(1023, Math.round((value / 2 ** power - 1) * 1024));
}

/**
 * How much of its colour a place has, from none to all, and the colour itself: at first it is the
 * one of who brings it, like a drop on wet paper. The light of the lighthouse brings the rest.
 */
export const spreadingColour = `
  uniform float revealClock; uniform float lightReach; uniform vec2 lighthouse;
  uniform sampler2D timeMap; uniform vec4 timeArea; uniform vec3 builderColours[5];
  float litBy(vec2 place) {
    float away = distance(place, lighthouse);
    // What is far and the sky behind light up together, with no line on the horizon
    away = min(away, 300.0) + max(away - 300.0, 0.0) * 0.36;
    return 1.0 - smoothstep(lightReach * 0.72 - 6.0, lightReach + 0.01, away);
  }
  float edgeOfLight(vec2 place) {
    float away = distance(place, lighthouse);
    float width = 5.0 + lightReach * 0.12;
    return lightReach > 0.0 ? exp(-pow(abs((away - lightReach * 0.86) / width), 2.0)) : 0.0;
  }
  vec4 spread(vec3 colour, vec3 place) {
    vec2 spot = (place.xz - timeArea.xy) / timeArea.zw;
    bool charted = place.y > 0.05 && all(greaterThan(spot, vec2(0.0))) && all(lessThan(spot, vec2(1.0)));
    vec2 time = charted ? texture2D(timeMap, spot).rg : vec2(99.0, 0.0);
    float dry = smoothstep(-0.18, 0.95, (revealClock - time.x) * 0.95);
    float lit = litBy(place.xz);
    float wet = smoothstep(0.02, 0.3, dry) * (1.0 - smoothstep(0.34, 0.92, dry)) * (1.0 - lit) * 0.5;
    vec3 paint = builderColours[int(clamp(time.y + 0.5, 0.0, 4.0))];
    vec3 shown = mix(colour, mix(paint, colour, 0.35), wet);
    shown += vec3(1.0, 0.84, 0.5) * edgeOfLight(place.xz) * 0.16;
    return vec4(shown, max(dry, lit));
  }`;

/** The ground and what lies on it: it never moves, it only gets its colour. */
export const takesColour: Extension = {
  name: 'takes colour',
  uniforms,
  shared: 'varying vec3 paintedPlace;',
  vertexEnd: 'paintedPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;',
  fragmentHead: spreadingColour,
  fragmentEnd: `if (revealClock < 90.0) {
    vec4 painted = spread(gl_FragColor.rgb, paintedPlace);
    // The page is behind, with its drawing: what has no colour yet lets it through
    gl_FragColor = vec4(painted.rgb * painted.a, painted.a);
  }`,
};

/**
 * What stands on the ground: it comes down softly to its place, each part at its time. The
 * attribute says when it lands and from how high.
 */
export const comesDown: Extension = {
  name: 'comes down',
  uniforms,
  shared: 'varying float arrival; varying vec2 landingPlace;',
  vertexHead: 'attribute vec2 landing; uniform float revealClock;',
  vertexEnd: `arrival = 1.0;
  landingPlace = vec2(0.0);
  if (revealClock < 90.0) {
    vec4 standing = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      standing = instanceMatrix * standing;
    #endif
    landingPlace = (modelMatrix * standing).xz;
    vec2 its = landing * ${landingScale.toFixed(1)};
    float t = clamp((revealClock - its.x) / ${landingSeconds.toFixed(2)} + 1.0, 0.0, 1.0);
    arrival = smoothstep(0.0, 0.3, t);
    float left = 1.0 - t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
    mvPosition.xyz += mat3(viewMatrix) * vec3(0.0, its.y * left, 0.0);
    gl_Position = t > 0.0 ? projectionMatrix * mvPosition : vec4(2.0, 2.0, 2.0, 1.0);
  }`,
  fragmentHead: `uniform float lightReach; uniform vec2 lighthouse;
  uniform float revealClock;
  // Four by four points that light up one after another: it appears without being transparent
  float grainOf(vec2 pixel) {
    vec2 p = mod(floor(pixel), 4.0);
    vec2 q = mod(p, 2.0);
    vec2 r = floor(p / 2.0);
    float small = q.x * 2.0 + q.y * 3.0 - q.x * q.y * 4.0;
    float large = r.x * 2.0 + r.y * 3.0 - r.x * r.y * 4.0;
    return (small * 4.0 + large + 0.5) / 16.0;
  }`,
  fragmentBody: 'if (arrival < 0.99 && grainOf(gl_FragCoord.xy) > arrival) discard;',
  fragmentEnd: `if (revealClock < 90.0 && lightReach > 0.0) {
    float away = distance(landingPlace, lighthouse);
    float width = 5.0 + lightReach * 0.12;
    gl_FragColor.rgb += vec3(1.0, 0.84, 0.5) * exp(-pow(abs((away - lightReach * 0.86) / width), 2.0)) * 0.16;
  }`,
};
