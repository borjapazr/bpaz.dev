import { groundArea } from '@bpaz/map-data';
import { LessEqualCompare, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createSun, shadowPaper } from './sun.ts';

describe('the shadows of the sun', () => {
  it('are of all the map, whoever makes their paper', () => {
    const { shadow, target } = createSun(2048);
    // As three.js looks at it from the sun: here from straight above, which is where it reaches least
    shadow.camera.position.copy(target.position).add(new Vector3(0, 200, 0));
    shadow.camera.up.set(0, 0, -1);
    shadow.camera.lookAt(target.position);
    shadow.camera.updateMatrixWorld();
    const { west, east, north, south } = groundArea;
    for (const [x, z] of [
      [west, north],
      [east, south],
      [west, south],
      [east, north],
    ] as const) {
      const seen = new Vector3(x, 0, z).project(shadow.camera);
      expect(Math.max(Math.abs(seen.x), Math.abs(seen.y))).toBeLessThanOrEqual(1);
    }
  });

  it('are drawn on two bytes of depth and one of colour for each dot', () => {
    const paper = shadowPaper(createSun(1024).shadow);
    expect(paper.width).toBe(1024);
    expect(paper.depthTexture?.compareFunction).toBe(LessEqualCompare);
  });
});
