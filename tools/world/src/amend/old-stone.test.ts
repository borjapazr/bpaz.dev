import { Document } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';

import { ageStone } from './old-stone.ts';

const cream = [0.87, 0.74, 0.49];
const grey = [0.62, 0.58, 0.47];

/** A mesh with a point of each colour. */
function wall(document: Document, colours: readonly (readonly number[])[]) {
  const buffer = document.getRoot().listBuffers()[0] ?? document.createBuffer();
  const [place, paint] = [
    new Float32Array(colours.length * 3),
    new Float32Array(colours.flat()),
  ].map((values) => document.createAccessor().setType('VEC3').setArray(values).setBuffer(buffer));
  const primitive = document
    .createPrimitive()
    .setMaterial(document.createMaterial('plain'))
    .setAttribute('POSITION', place ?? null)
    .setAttribute('COLOR_0', paint ?? null);
  document.createNode().setMesh(document.createMesh().addPrimitive(primitive));
  return primitive;
}

describe('the stone of the square', () => {
  it('gets old where it is of the cathedral, and leaves the houses and the windows alone', () => {
    const document = new Document();
    const cathedral = wall(document, [cream, cream, cream, [0.01, 0.01, 0.01]]);
    const house = wall(document, [grey, grey, cream]);
    expect(ageStone(document)).toBe(3);
    expect(cathedral.getMaterial()?.getName()).toBe('old-stone');
    expect(house.getMaterial()?.getName()).toBe('plain');
    const [red = 1, , blue = 1] = cathedral.getAttribute('COLOR_0')?.getElement(0, []) ?? [];
    expect(red).toBeLessThan(0.6);
    // Less yellow than it was: granite is grey
    expect(blue / red).toBeGreaterThan(0.65);
    expect(cathedral.getAttribute('COLOR_0')?.getElement(3, [])[0]).toBeCloseTo(0.01);
  });
});
