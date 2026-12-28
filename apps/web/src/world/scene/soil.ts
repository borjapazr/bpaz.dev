import type { Extension } from './extend-material.ts';

/**
 * The picture of the ground has a pixel for each step that somebody takes: from the air it is a country,
 * and at the door of a house it was felt. From near, grass has blades and clumps, sand has its grains, and
 * paths have grit. It is drawn with the picture of the granite, that was already there. Needs `stoneWalls`
 * before.
 */
export const soil: Extension = {
  name: 'soil',
  fragmentHead: /* glsl */ `
    /** Light and shade of the granite, that is one more or less. */
    float speckle(vec2 at) { return 4.6 * texture2D(rock, at).g; }
    float dice(vec2 cell) { return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453); }
    float tuft(vec2 at) {
      vec2 cell = floor(at);
      vec2 way = fract(at);
      way *= way * (3.0 - 2.0 * way);
      return mix(mix(dice(cell), dice(cell + vec2(1.0, 0.0)), way.x),
        mix(dice(cell + vec2(0.0, 1.0)), dice(cell + vec2(1.0, 1.0)), way.x), way.y);
    }`,
  fragmentBody: /* glsl */ `{
    float near = 1.0 - smoothstep(12.0, 62.0, length(vViewPosition));
    float isFlat = smoothstep(0.5, 0.72, rockFace.y);
    vec3 own = diffuseColor.rgb;
    vec2 at = rockPlace.xz;
    float isGrass = smoothstep(0.015, 0.075, own.g - max(own.r * 0.94, own.b * 1.5)) * isFlat;
    float isSand = (1.0 - isGrass) * isFlat * smoothstep(0.05, 0.12, own.r - own.b) * smoothstep(0.24, 0.4, own.r);
    // From the air: no meadow is of one green
    float clump = speckle(at * 0.047 + 0.31);
    vec3 grass = own * mix(1.0, clump, 0.26);
    grass = mix(grass, grass * vec3(1.16, 1.0, 0.72), smoothstep(0.96, 1.3, speckle(at.yx * 0.083)) * 0.55);
    if (near > 0.0) {
      // Blades that lean to two sides, longer than wide, in tufts of a hand
      float blades = tuft(vec2(at.x * 23.0 + at.y * 9.0, at.y * 7.0 - at.x * 2.0)) * 0.55
        + tuft(vec2(at.x * 19.0 - at.y * 11.0, at.y * 6.0 + at.x * 3.0) + 7.0) * 0.45;
      float tufts = tuft(at * 2.6) * 0.6 + tuft(at * 0.9 + 3.0) * 0.4;
      grass *= mix(1.0, (0.5 + blades) * (0.74 + tufts * 0.52), near);
      float grains = tuft(at * 31.0) * 0.6 + tuft(at * 6.0) * 0.4;
      own *= mix(1.0, 0.72 + grains * 0.56, (1.0 - isGrass) * isFlat * (0.35 + isSand * 0.5) * near);
    }
    // The picture is a bit greener than any meadow
    grass = mix(vec3(dot(grass, vec3(0.3, 0.59, 0.11))), grass, 0.86);
    diffuseColor.rgb = mix(own, grass, isGrass);
  }`,
};
