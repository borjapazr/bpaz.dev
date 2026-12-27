import type { Extension } from './extend-material.ts';
import { granite } from './granite.ts';

/**
 * What both have: noise from the picture of the granite, that is already there, and lines between blocks
 * that fade away before they are thinner than a pixel. All of it in metres of the map, so a wall keeps its
 * courses round a corner.
 */
const shared = /* glsl */ `
  float grain(vec2 at) { return texture2D(rock, at).g * 4.6; }
  float hashOf(vec2 at) { return fract(sin(dot(at, vec2(127.1, 311.7))) * 43758.5453); }
  /** 1 in a joint, and how much of it is left when it is seen from far. */
  float jointOf(vec2 inside, vec2 size, float wide) {
    vec2 edge = min(inside, 1.0 - inside) * size;
    vec2 soft = fwidth(inside * size) * 0.75 + 0.004;
    vec2 line = 1.0 - smoothstep(vec2(wide), vec2(wide) + soft, edge);
    float seen = clamp(1.0 - max(soft.x, soft.y) * 9.0, 0.0, 1.0);
    return max(line.x, line.y) * seen;
  }`;

/**
 * Granite of a wall that has been in the rain for some centuries: courses of blocks, none of them of the
 * same colour, water that has come down from each ledge, a dark crust on what looks up and the golden
 * lichen that Santiago has instead of gilding.
 */
export const oldStone: Extension = {
  ...granite('old stone', ''),
  name: 'old stone',
  fragmentHead: `uniform sampler2D rock;${shared}`,
  fragmentBody: /* glsl */ `{
    // Windows and doors are dark, and they stay as they are
    float isStone = smoothstep(0.1, 0.2, diffuseColor.r);
    vec3 side = pow(abs(rockFace), vec3(4.0));
    side /= side.x + side.y + side.z;
    vec3 near = rockPlace / 2.3;
    vec3 stone = 4.6 * (texture2D(rock, near.zy).rgb * side.x
      + texture2D(rock, near.xz).rgb * side.y + texture2D(rock, near.xy).rgb * side.z);
    float isWall = 1.0 - smoothstep(0.35, 0.7, abs(rockFace.y));
    vec2 wall = side.x > side.z ? rockPlace.zy : rockPlace.xy;

    // Courses of blocks, each one half a block from the one under it
    vec2 size = vec2(0.52, 0.235);
    float course = floor(wall.y / size.y);
    vec2 at = vec2(wall.x / size.x + 0.5 * mod(course, 2.0), wall.y / size.y);
    float joint = jointOf(fract(at), size, 0.006) * isWall;
    float own = hashOf(vec2(floor(at.x), course));
    vec3 aged = diffuseColor.rgb * mix(vec3(1.0), stone, 0.85);
    aged *= mix(1.0, 0.84 + own * 0.34, isWall);
    aged *= mix(vec3(1.0), vec3(0.96, 1.0, 1.03), step(0.7, own) * isWall);

    // Water comes down in stripes, more in some places than in others
    float where = grain(wall * vec2(0.045, 0.03) + 0.31);
    float stripes = grain(vec2(wall.x * 0.62, wall.y * 0.028));
    float rain = smoothstep(0.86, 1.5, stripes * mix(0.72, 1.28, smoothstep(0.7, 1.25, where)));
    aged *= mix(1.0, 0.6, rain * isWall);

    // A crust on what looks up, and at the foot of the walls, where it never dries
    float patches = grain(rockPlace.xz * 0.16 + rockPlace.y * 0.07);
    float crust = smoothstep(0.35, 0.95, rockFace.y) * smoothstep(0.7, 1.15, patches);
    float damp = (1.0 - smoothstep(4.2, 5.3, rockPlace.y)) * smoothstep(0.75, 1.2, grain(wall * 0.21));
    aged = mix(aged, vec3(0.105, 0.11, 0.08) * stone, clamp(crust * 0.62 + damp * 0.34, 0.0, 0.75));

    // Lichen, the higher the more: it is what turns gold when the sun goes down
    float gold = grain(rockPlace.xy * 0.13 + rockPlace.z * 0.09) * 0.6 + grain(rockPlace.zy * 0.47) * 0.4;
    float grows = smoothstep(1.02, 1.32, gold + smoothstep(5.0, 13.0, rockPlace.y) * 0.16);
    aged = mix(aged, vec3(0.6, 0.4, 0.13) * mix(vec3(1.0), stone, 0.6), grows * 0.42);

    aged *= 1.0 - joint * 0.45;
    diffuseColor.rgb = mix(diffuseColor.rgb, aged * 1.3, isStone);
  }`,
};

/** Slabs worn by eight centuries of boots, with moss where nobody steps. */
const slabs = /* glsl */ `
  vec3 wornBy(vec3 colour, vec2 floorAt) {
    vec3 stone = 4.6 * texture2D(rock, floorAt / 1.9).rgb;
    vec2 size = vec2(0.92, 0.56);
    float row = floor(floorAt.y / size.y);
    // Slabs of the same row are of the same width, and no row begins where the one before
    vec2 at = vec2(floorAt.x / size.x + hashOf(vec2(row, 3.0)), floorAt.y / size.y);
    float joint = jointOf(fract(at), size, 0.009);
    float own = hashOf(vec2(floor(at.x), row));
    vec3 aged = colour * mix(vec3(1.0), stone, 0.85) * (0.8 + own * 0.26);
    float stains = grain(floorAt * 0.071 + 0.4) * 0.6 + grain(floorAt * 0.23) * 0.4;
    aged *= mix(1.0, 0.66, smoothstep(0.98, 1.35, stains));
    float moss = smoothstep(0.95, 1.25, grain(floorAt * 0.11 + 0.7)) * joint;
    return mix(aged * (1.0 - joint * 0.5), vec3(0.13, 0.17, 0.06) * stone, moss * 0.75);
  }`;

export const oldPaving: Extension = {
  ...granite('old paving', ''),
  name: 'old paving',
  fragmentHead: `uniform sampler2D rock;${shared}${slabs}`,
  fragmentBody: 'diffuseColor.rgb = wornBy(diffuseColor.rgb, rockPlace.xz);',
};

/** The old town is paved from wall to wall, and not only where the picture of the square is. */
const oldTown = { x: 1.8, z: 14.6, wide: 12.2, long: 9.4 } as const;

/** On the picture of the ground, only where it is grey and in the old town. Needs `stoneWalls` before. */
export const pavedTown: Extension = {
  name: 'paved town',
  fragmentHead: `${shared}${slabs}`,
  fragmentBody: /* glsl */ `{
    vec2 fromTown = (rockPlace.xz - vec2(${oldTown.x.toFixed(1)}, ${oldTown.z.toFixed(1)}))
      / vec2(${oldTown.wide.toFixed(1)}, ${oldTown.long.toFixed(1)});
    float isTown = 1.0 - smoothstep(0.86, 1.0, length(fromTown));
    if (isTown > 0.0) {
      vec3 own = diffuseColor.rgb;
      // Grass is green, and asphalt is dark
      float isGrey = 1.0 - smoothstep(0.06, 0.13, max(own.r, max(own.g, own.b)) - min(own.r, own.b) - 0.06);
      float isPale = smoothstep(0.2, 0.3, own.r) * smoothstep(0.7, 0.85, rockFace.y);
      diffuseColor.rgb = mix(own, wornBy(own, rockPlace.xz), isTown * isGrey * isPale);
    }
  }`,
};
