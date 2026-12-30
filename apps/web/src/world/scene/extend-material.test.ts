import { ShaderChunk, ShaderLib } from 'three';
import { describe, expect, it } from 'vitest';

import { lighten } from './extend-material.ts';

const chunks = new Map(Object.entries(ShaderChunk));
/** What three.js puts in the place of each `#include`, as the card gets it. */
const whole = (shader: string): string =>
  shader.replaceAll(/#include <(\w+)>/g, (_, name: string) => whole(chunks.get(name) ?? ''));
/** The names of what goes from the first shader to the second one. */
const carried = (shader: string): readonly string[] =>
  [...whole(shader).matchAll(/varying \w+ (\w+)/g)].map(([, name = '']) => name);

describe('what each corner of the map carries (PRF-20)', () => {
  const { vertexShader, fragmentShader } = lighten(ShaderLib.lambert, true);
  const repeated = ['vViewPosition', 'vFogDepth', 'vDirectionalShadowCoord', 'vEmissiveMapUv'];

  it('says where it is only once, and nothing that comes from there', () => {
    for (const shader of [vertexShader, fragmentShader]) {
      expect(carried(shader)).toContain('mapPlace');
      for (const name of repeated) expect(carried(shader)).not.toContain(name);
    }
    // It is what three.js does by itself
    expect(carried(ShaderLib.lambert.vertexShader)).toEqual(expect.arrayContaining(repeated));
  });

  it('gives each dot all that it had before', () => {
    for (const name of repeated) expect(whole(fragmentShader)).toContain(name);
    expect(whole(fragmentShader)).toMatch(/vViewPosition = -\(viewMatrix/);
    expect(whole(fragmentShader)).toMatch(/vDirectionalShadowCoord\[0\] = directionalShadowMatrix/);
  });

  it('keeps the light of a sign that is not laid as its picture', () => {
    expect(carried(lighten(ShaderLib.lambert, false).fragmentShader)).toContain('vEmissiveMapUv');
  });

  it('says so if three.js changes, and does not draw something else', () => {
    expect(() => lighten({ vertexShader: '', fragmentShader: '' }, false)).toThrow('three.js');
  });
});
