import { Document, type Primitive } from '@gltf-transform/core';
import { simplifyPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { beforeAll, describe, expect, it } from 'vitest';

import { lightenPainted } from './painted.ts';

const side = 40;
const beard = 0.3;
/** A flat cheek of a metre, with a dark spot in the middle of it: a beard, and nothing that sticks out. */
function cheek(): Primitive {
  const document = new Document();
  const [points, colours, order]: [number[], number[], number[]] = [[], [], []];
  for (let row = 0; row <= side; row++) {
    for (let column = 0; column <= side; column++) {
      const [x, y] = [column / side - 0.5, row / side - 0.5];
      points.push(x, y, 0);
      colours.push(...(Math.hypot(x, y) < beard ? [0.02, 0.01, 0.01] : [0.8, 0.5, 0.4]));
      if (row === side || column === side) continue;
      const at = row * (side + 1) + column;
      order.push(at, at + 1, at + side + 1, at + 1, at + side + 2, at + side + 1);
    }
  }
  const three = (values: readonly number[]) =>
    document.createAccessor().setType('VEC3').setArray(new Float32Array(values));
  return document
    .createPrimitive()
    .setAttribute('POSITION', three(points))
    .setAttribute('COLOR_0', three(colours))
    .setIndices(document.createAccessor().setType('SCALAR').setArray(new Uint32Array(order)));
}

const facesOf = (primitive: Primitive) => (primitive.getIndices()?.getCount() ?? 0) / 3;

/** In how many of a thousand places it has the colour that it had. */
function wrongPlacesOf(primitive: Primitive): number {
  const [place, colour, order] = [
    primitive.getAttribute('POSITION'),
    primitive.getAttribute('COLOR_0'),
    primitive.getIndices(),
  ];
  if (!place || !colour || !order) return Infinity;
  const faces = Array.from({ length: order.getCount() / 3 }, (_, face) =>
    [0, 1, 2].map((corner) => {
      const index = order.getScalar(face * 3 + corner);
      const [x = 0, y = 0] = place.getElement(index, []);
      return { x, y, red: colour.getElement(index, [])[0] ?? 0 };
    }),
  );
  const redAt = (x: number, y: number): number | null => {
    for (const [a, b, c] of faces) {
      if (!a || !b || !c) continue;
      const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
      const v = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / area;
      const w = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / area;
      if (v >= 0 && w >= 0 && v + w <= 1) return a.red + (b.red - a.red) * v + (c.red - a.red) * w;
    }
    return null;
  };
  let wrong = 0;
  for (let index = 0; index < 1024; index++) {
    const [x, y] = [((index % 32) + 0.5) / 32 - 0.5, (Math.floor(index / 32) + 0.5) / 32 - 0.5];
    const isDark = (redAt(x, y) ?? 1) < 0.41;
    if (isDark !== Math.hypot(x, y) < beard) wrong += 1;
  }
  return wrong;
}

describe('a painted face that loses points (LIF-16)', () => {
  beforeAll(() => MeshoptSimplifier.ready);

  it('keeps the edge of its beard with a tenth of its faces, and not only its shape', () => {
    const [whole, painted, plain] = [cheek(), cheek(), cheek()];
    lightenPainted(painted, { ratio: 0.1, paint: 0.8 });
    simplifyPrimitive(plain, { simplifier: MeshoptSimplifier, ratio: 0.1, error: 1 });
    expect(facesOf(painted)).toBeLessThanOrEqual(facesOf(whole) * 0.1);
    expect(wrongPlacesOf(painted)).toBeLessThan(wrongPlacesOf(plain) / 2);
  });
});
