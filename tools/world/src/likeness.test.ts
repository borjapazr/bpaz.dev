import { Document, type TypedArray } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';

import { farthest, looksLike } from './likeness.ts';

const [a, b, c, d] = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
] as const;
type Corner = readonly [x: number, y: number, z: number];

/** A square wall of two faces, and how much sky each of its points sees. */
function wallOf(
  corners: readonly Corner[],
  order: readonly number[],
  { sky = [255, 255, 255, 255], colour = [1, 1, 1, 1] as [number, number, number, number] } = {},
): Document {
  const document = new Document();
  const buffer = document.createBuffer();
  const numbers = (type: 'VEC3' | 'SCALAR', array: TypedArray) =>
    document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const wall = document
    .createPrimitive()
    .setAttribute('POSITION', numbers('VEC3', new Float32Array(corners.flat())))
    .setAttribute('_LIGHT', numbers('SCALAR', new Uint8Array(sky)))
    .setIndices(numbers('SCALAR', new Uint16Array(order)))
    .setMaterial(document.createMaterial('stone').setBaseColorFactor(colour));
  document.createNode().setMesh(document.createMesh().addPrimitive(wall));
  return document;
}
const wall = wallOf([a, b, c, d], [0, 1, 2, 0, 2, 3]);

describe('what a piece looks like', () => {
  it('is the same with another light, and with its points and its faces in another order', () => {
    const baked = wallOf([a, b, c, d], [0, 1, 2, 0, 2, 3], { sky: [10, 200, 30, 40] });
    const turned = wallOf([c, d, a, b], [1, 2, 0, 3, 0, 2]);
    expect(looksLike(baked, wall)).toBe(true);
    expect(looksLike(turned, wall)).toBe(true);
  });

  it('is the same if something has moved less than anybody can see', () => {
    const almost = wallOf([a, b, [1.001, 1, 0.002], d], [0, 1, 2, 0, 2, 3]);
    expect(looksLike(almost, wall)).toBe(true);
  });

  it('is another one if a corner moves a finger, if it is painted or if a face is missing', () => {
    const moved = wallOf([a, b, [1, 1.01, 0], d], [0, 1, 2, 0, 2, 3]);
    const painted = wallOf([a, b, c, d], [0, 1, 2, 0, 2, 3], { colour: [1, 0.9, 1, 1] });
    const broken = wallOf([a, b, c, d], [0, 1, 2]);
    for (const other of [moved, painted, broken]) expect(looksLike(other, wall)).toBe(false);
  });
});

describe('how far apart two pictures are', () => {
  const size = { width: 96, height: 96 };
  const grey = { ...size, data: new Uint8Array(96 * 96 * 3).fill(120) };

  it('is nothing for a grain, and a lot for something that was not there', () => {
    const grainy = { ...size, data: grey.data.map((dot, index) => dot + (index % 2 ? 9 : -9)) };
    const shaded = {
      ...size,
      data: grey.data.map((dot, index) =>
        index < 96 * 3 * 24 && index % (96 * 3) < 72 ? 90 : dot,
      ),
    };
    expect(farthest(grey, grainy)).toBeLessThan(1);
    expect(farthest(grey, shaded)).toBeGreaterThan(20);
  });

  it('is all of it when they are not of the same size', () => {
    expect(farthest(grey, { ...grey, width: 48, height: 192 })).toBe(255);
  });
});
