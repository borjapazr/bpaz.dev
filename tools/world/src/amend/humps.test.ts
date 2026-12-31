import { Document, type Primitive } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';

import { Ground } from './ground.ts';
import { humpsUnder } from './humps.ts';

/** A sheet of 4 by 4 metres, with a point at each metre and the height that somebody says. */
function sheet(
  heightOf: (x: number, z: number) => number,
  [from, to]: readonly [number, number] = [-2, 2],
): Primitive {
  const document = new Document();
  const [points, order]: [number[], number[]] = [[], []];
  const across = to - from + 1;
  for (let z = from; z <= to; z++)
    for (let x = from; x <= to; x++) points.push(x, heightOf(x, z), z);
  for (let row = 0; row < across - 1; row++) {
    for (let column = 0; column < across - 1; column++) {
      const first = row * across + column;
      order.push(first, first + across, first + 1, first + 1, first + across, first + across + 1);
    }
  }
  return document
    .createPrimitive()
    .setAttribute(
      'POSITION',
      document.createAccessor().setType('VEC3').setArray(new Float32Array(points)),
    )
    .setIndices(document.createAccessor().setArray(new Uint16Array(order)));
}
const groundOf = (primitive: Primitive) => {
  const ground = new Ground();
  ground.add(primitive);
  return ground;
};

/** Flat, with one point that is higher than the rest. */
const humped = (x: number, z: number) => (x === 0 && z === 0 ? 1.08 : 1);

describe('the ground under a road (WLD-04)', () => {
  const road = sheet(() => 1.05);

  it('stays where it is when it does not touch it', () => {
    const lower = humpsUnder(groundOf(sheet(() => 1)), [road]);
    expect(lower(0, 0)).toBe(0);
  });

  it('goes down where it is a hump, and leaves air for the packing', () => {
    const lower = humpsUnder(groundOf(sheet(humped)), [road]);
    const after = groundOf(sheet((x, z) => humped(x, z) - lower(x, z)));
    expect(lower(0, 0)).toBeGreaterThan(0.045);
    for (let x = -1; x <= 1; x += 0.1)
      for (let z = -1; z <= 1; z += 0.1) expect(after.at(x, z)).toBeLessThan(1.05 - 0.015);
  });

  it('does not touch a bank that is over it', () => {
    const lower = humpsUnder(groundOf(sheet(() => 1.6)), [road]);
    expect(lower(0, 0)).toBe(0);
  });

  it('lets the grass come over the edge', () => {
    const narrow = sheet(() => 1.05, [0, 1]);
    const lower = humpsUnder(groundOf(sheet((x) => (x === 2 ? 1.1 : 1))), [narrow]);
    expect(lower(2, 0)).toBe(0);
  });
});
