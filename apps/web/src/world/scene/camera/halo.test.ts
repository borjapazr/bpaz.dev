import { Mesh, ShaderMaterial } from 'three';
import { describe, expect, it } from 'vitest';

import { createHeightMap } from '../../domain/height-map.ts';
import { createHalo } from './halo.ts';

const around = { west: -9, east: 9, north: -9, south: 9 };
/** How many metres its line may come towards the eye, round something as big as a buoy. */
function comesForward(height: number): unknown {
  const ground = createHeightMap(around);
  ground.stand({ x: 0, y: height, z: 0 }, 8);
  const halo = createHalo(ground);
  halo.show({ x: 0, z: 0, reach: 2.1 });
  const line = halo.group.children.at(-1);
  return line instanceof Mesh && line.material instanceof ShaderMaterial
    ? line.material.uniforms['most']?.value
    : null;
}

describe('the halo of what can be pressed (NAV-03)', () => {
  it('goes behind a buoy: on the water there is no slope to come out of', () => {
    expect(comesForward(0)).toBe(0);
  });

  it('comes out of the ground, and never as much as to be drawn over what it goes round', () => {
    expect(comesForward(4)).toBeGreaterThan(0.5);
    expect(comesForward(4)).toBeLessThan(2.1);
  });
});
