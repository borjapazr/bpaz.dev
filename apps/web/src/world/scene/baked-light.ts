import type { Extension } from './extend-material.ts';

/** Corners are never black: this much of their colour stays. */
const darkest = 0.3;

/** How much sky each point sees. Blender works it out once: see `art/world/bake_light.py`. */
export const bakedLight: Extension = {
  name: 'baked light',
  shared: 'varying float openSky;',
  vertexHead: 'attribute float _light;',
  vertexBody: 'openSky = _light;',
  fragmentBody: `diffuseColor.rgb *= ${darkest.toFixed(2)} + ${(1 - darkest).toFixed(2)} * openSky;`,
};
