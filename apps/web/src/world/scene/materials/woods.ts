import type { Extension } from './extend-material.ts';

/** How much of autumn there is in the woods, from 0 to 1. The fields write it, and every leaf reads it. */
export const autumnNow = { value: 0 };

/** The name that these trees have in every layer, given by `tools/world/src/stand-ins.ts`. */
export const isWood = (name: string): boolean => name.startsWith('season_woods');

/**
 * Oaks and chestnuts change, each one in its moment and with its own colour, and the rest of the wood
 * goes on green. Only leaves: what has more red than green is bark.
 */
export const autumn: Extension = {
  name: 'autumn',
  uniforms: { autumnNow },
  vertexHead: `varying vec2 turning;`,
  vertexBody: `#ifdef USE_INSTANCING
      vec2 root = floor(instanceMatrix[3].xz * 7.0);
      turning = fract(sin(vec2(dot(root, vec2(12.99, 78.23)), dot(root, vec2(39.35, 11.14)))) * 43758.55);
    #else
      turning = vec2(1.0, 0.0);
    #endif`,
  fragmentHead: `uniform float autumnNow; varying vec2 turning;`,
  fragmentBody: `{
      float leaf = smoothstep(-0.01, 0.03, diffuseColor.g - diffuseColor.r);
      float own = smoothstep(turning.x * 0.55, turning.x * 0.55 + 0.4, autumnNow) * step(turning.x, 0.58);
      float light = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
      vec3 warm = mix(vec3(1.9, 0.98, 0.2), vec3(1.75, 0.62, 0.16), turning.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, warm * light, leaf * own * 0.86);
    }`,
};
