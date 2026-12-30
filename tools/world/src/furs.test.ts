import { Document } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';

import { wearFurs } from './furs.ts';

describe('the masks of the carnival (LIF-16)', () => {
  it('have fur behind the head, and nothing changes in their face', () => {
    const document = new Document();
    const buffer = document.createBuffer();
    const accessor = (numbers: readonly number[]) =>
      document
        .createAccessor()
        .setType('VEC3')
        .setArray(new Float32Array(numbers))
        .setBuffer(buffer);
    const [skin, cloth] = [
      [0.81, 0.47, 0.32],
      [0.54, 0.04, 0.03],
    ] as const;
    const primitive = document
      .createPrimitive()
      .setAttribute('POSITION', accessor([0, 1.03, 0.12, 0, 1.03, -0.1, 0, 0.7, -0.1]))
      .setAttribute('COLOR_0', accessor([...skin, ...skin, ...cloth]));
    document.createNode('move_mask0').setMesh(document.createMesh().addPrimitive(primitive));
    expect(wearFurs(document)).toBe(1);
    const colours = primitive.getAttribute('COLOR_0');
    expect(colours?.getElement(0, [])[0]).toBeCloseTo(0.81);
    expect(colours?.getElement(1, [])[0]).toBeLessThan(0.1);
    expect(colours?.getElement(2, [])[0]).toBeCloseTo(0.54);
  });
});
