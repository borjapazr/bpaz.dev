import { Document, type Node, type Primitive } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { beforeAll, describe, expect, it } from 'vitest';

import { pointsOnMap, redraw } from './redraw.ts';

const rules = { metres: 0.045, smallest: 0.09 };
beforeAll(() => MeshoptSimplifier.ready);

/** A piece travels this much smaller than it is, and its node makes it big again. */
const shrunk = 40;

interface Drawn {
  readonly document: Document;
  readonly node: Node;
  readonly primitive: Primitive;
}
/** A field of so many squares on each side, that lies on the map at some height. Its colour goes from one row to the next. */
function field(
  metres: number,
  pieces: number,
  colourOf: (row: number) => readonly [number, number, number] = () => [0.5, 0.5, 0.5],
): Drawn {
  const document = new Document();
  const buffer = document.createBuffer();
  const [places, looks, colours, order]: [number[], number[], number[], number[]] = [
    [],
    [],
    [],
    [],
  ];
  for (let row = 0; row <= pieces; row++)
    for (let column = 0; column <= pieces; column++) {
      places.push(((column / pieces) * metres) / shrunk, 0, ((row / pieces) * metres) / shrunk);
      looks.push(0, 1, 0);
      colours.push(...colourOf(row));
    }
  for (let row = 0; row < pieces; row++)
    for (let column = 0; column < pieces; column++) {
      const a = row * (pieces + 1) + column;
      const [b, c, d] = [a + 1, a + pieces + 2, a + pieces + 1];
      order.push(a, c, b, a, d, c);
    }
  const accessor = (values: readonly number[]) =>
    document.createAccessor().setType('VEC3').setArray(new Float32Array(values)).setBuffer(buffer);
  const primitive = document
    .createPrimitive()
    .setAttribute('POSITION', accessor(places))
    .setAttribute('NORMAL', accessor(looks))
    .setAttribute('COLOR_0', accessor(colours))
    .setIndices(
      document
        .createAccessor()
        .setType('SCALAR')
        .setArray(new Uint32Array(order))
        .setBuffer(buffer),
    );
  const mesh = document.createMesh().addPrimitive(primitive);
  const node = document
    .createNode()
    .setMesh(mesh)
    .setScale([shrunk, shrunk, shrunk])
    .setTranslation([10, 4, -20]);
  document.createScene().addChild(node);
  return { document, node, primitive };
}
const facesOf = (primitive: Primitive) => (primitive.getIndices()?.getCount() ?? 0) / 3;
const onTheMap = ({ node, primitive }: Drawn) => {
  const position = primitive.getAttribute('POSITION');
  if (!position) throw new Error('It has nothing');
  const points = pointsOnMap(node, position);
  return Array.from({ length: points.length / 3 }, (_, index) => [
    points[index * 3] ?? 0,
    points[index * 3 + 1] ?? 0,
    points[index * 3 + 2] ?? 0,
  ]);
};

describe('a piece that is drawn again to be seen from afar', () => {
  it('counts in metres of the map, although it travels shrunk', () => {
    const drawn = field(6, 12);
    expect(facesOf(drawn.primitive)).toBe(288);
    redraw(drawn.document, drawn.node, drawn.primitive, rules);
    expect(facesOf(drawn.primitive)).toBeLessThanOrEqual(8);
    // It is where it was, and as big as it was
    const points = onTheMap(drawn);
    const [xs, ys, zs] = [0, 1, 2].map((axis) => points.map((point) => point[axis] ?? 0));
    expect(Math.min(...(xs ?? []))).toBeCloseTo(10, 1);
    expect(Math.max(...(xs ?? []))).toBeCloseTo(16, 1);
    expect(Math.max(...(zs ?? []))).toBeCloseTo(-14, 1);
    expect(ys?.every((y) => Math.abs(y - 4) < 0.01)).toBe(true);
  });

  it('what is small on the map goes, and not what is small in its own numbers', () => {
    // Fifteen centimetres in the numbers that travel: six metres
    const big = field(6, 2);
    redraw(big.document, big.node, big.primitive, rules);
    expect(facesOf(big.primitive)).toBeGreaterThan(0);
    const speck = field(0.05, 2);
    redraw(speck.document, speck.node, speck.primitive, rules);
    expect(speck.primitive.isDisposed()).toBe(true);
  });

  it('each corner that is left takes after what there was round it', () => {
    // Tiles, one row light and the next one dark: from afar it is of the colour between both
    const roof = field(6, 24, (row) => (row % 2 === 0 ? [1, 0.5, 0.2] : [0.4, 0.2, 0.1]));
    redraw(roof.document, roof.node, roof.primitive, rules);
    const colour = roof.primitive.getAttribute('COLOR_0');
    const reds = Array.from(
      { length: colour?.getCount() ?? 0 },
      (_, index) => colour?.getElement(index, [])[0] ?? 0,
    );
    expect(reds.length).toBeGreaterThan(0);
    for (const red of reds) {
      expect(red).toBeGreaterThan(0.5);
      expect(red).toBeLessThan(0.9);
    }
  });
});
