import { Document } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';

import { digBed, layRivers, readRivers, shoreOf } from './rivers.ts';

/** A river that goes to the east, a metre and a half wide, with the levels that it is told. */
function draw(levels: readonly number[]) {
  const document = new Document();
  const points = levels.flatMap((level, row) =>
    [-0.75, -0.375, 0, 0.375, 0.75].flatMap((side) => [row * 0.5, level, side]),
  );
  const position = document
    .createAccessor()
    .setType('VEC3')
    .setArray(new Float32Array(points))
    .setBuffer(document.createBuffer());
  return { document, primitive: document.createPrimitive().setAttribute('POSITION', position) };
}
const along = Array.from({ length: 60 }, (_, row) => 5 - row * 0.02);

describe('a river', () => {
  it('is born as a thread and grows', () => {
    const [river = []] = readRivers(draw(along).primitive);
    expect(river[0]?.width).toBeLessThan(0.3);
    expect(river[30]?.width).toBeCloseTo(1.5);
  });

  it('never goes up, whatever the paper said', () => {
    const [river = []] = readRivers(
      draw(along.map((level, row) => (row === 20 ? 9 : level))).primitive,
    );
    const levels = river.map(({ level }) => level);
    expect(levels).toEqual(levels.toSorted((one, other) => other - one));
  });

  it('goes under the sea at its mouth, and stops at its last metre if it meets another', () => {
    const [toTheSea = []] = readRivers(draw(along.map((level) => level - 3.7)).primitive);
    expect(toTheSea.at(-1)?.level).toBeLessThan(0);
    const [toAnother = []] = readRivers(draw(along).primitive);
    expect(toAnother.at(-1)?.level).toBeCloseTo(3.83, 1);
  });

  it('is dug: no ground comes out of its water, and far from it nothing changes', () => {
    const shore = shoreOf(readRivers(draw(along).primitive));
    const water = shore(15, 0)?.level ?? 0;
    for (const side of [-0.7, 0, 0.7]) expect(digBed(shore, 15, 6, side)).toBeLessThan(water);
    expect(digBed(shore, 15, 6, 4)).toBe(6);
    expect(digBed(shore, 200, 6, 0)).toBe(6);
  });

  it('tells each point where it is, so that the current knows where to go', () => {
    const { document, primitive } = draw(along);
    layRivers(document, primitive, readRivers(primitive));
    const flow = primitive.getAttribute('_FLOW');
    expect(flow?.getElement(0, []).slice(0, 2)).toEqual([-1, 0]);
    expect(flow?.getElement(10 * 5 + 4, []).slice(0, 2)).toEqual([1, 5]);
  });

  it('keeps its face up', () => {
    const { document, primitive } = draw(along);
    layRivers(document, primitive, readRivers(primitive));
    const position = primitive.getAttribute('POSITION');
    // As it was drawn: the first point of each row, to the north
    expect(position?.getElement(30 * 5, [])[2]).toBeLessThan(0);
  });
});
