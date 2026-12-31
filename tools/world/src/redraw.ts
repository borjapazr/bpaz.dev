import type { Accessor, Document, Node, Primitive } from '@gltf-transform/core';
import { compactPrimitive } from '@gltf-transform/functions';

import { lighterOf, loosePartsOf, type Rules, type Side } from './lighten.ts';
import { at, cross, dot, less, moved, unit, type Vector } from './plan/vector.ts';

/** Where the points of a primitive are on the map, in metres: a piece travels shrunk, and its node makes it big again. */
export function pointsOnMap(node: Node, position: Accessor): Float32Array {
  const matrix = node.getWorldMatrix();
  return Float32Array.from(
    Array.from({ length: position.getCount() }, (_, index) => {
      const [x = 0, y = 0, z = 0] = position.getElement(index, []);
      return moved(matrix, [x, y, z]);
    }).flat(),
  );
}

/**
 * The faces of a primitive, by what they are painted with. Its colours are dots of a tiny picture, one next to the
 * other: a face with a corner in each of two of them would have all the ones that are between them.
 */
export function byColour(primitive: Primitive): readonly Uint32Array[] {
  const order = [...(primitive.getIndices()?.getArray() ?? [])];
  const places = primitive.getAttribute('TEXCOORD_0');
  if (!places || !primitive.getMaterial()?.getName().startsWith('Palette')) {
    return [new Uint32Array(order)];
  }
  const groups = new Map<string, number[]>();
  for (let first = 0; first + 2 < order.length; first += 3) {
    const [a = 0, b = 0, c = 0] = order.slice(first, first + 3);
    const [across = 0, down = 0] = places.getElement(a, []);
    const name = `${across.toFixed(3)} ${down.toFixed(3)}`;
    const own = groups.get(name) ?? [];
    own.push(a, b, c);
    groups.set(name, own);
  }
  return [...groups.values()].map((own) => new Uint32Array(own));
}

/** The three columns of what turns and stretches a node. */
const columnsOf = (matrix: ArrayLike<number>): readonly [Vector, Vector, Vector] => [
  [at(matrix, 0), at(matrix, 1), at(matrix, 2)],
  [at(matrix, 4), at(matrix, 5), at(matrix, 6)],
  [at(matrix, 8), at(matrix, 9), at(matrix, 10)],
];

/** From the map back to the numbers of a piece: where a point is, and towards where a face looks. */
function backTo(node: Node): { place(on: Vector): Vector; looks(on: Vector): Vector } {
  const matrix = node.getWorldMatrix();
  const [x, y, z] = columnsOf(matrix);
  const whole = dot(x, cross(y, z));
  const from: Vector = [at(matrix, 12), at(matrix, 13), at(matrix, 14)];
  return {
    place(on) {
      const away = less(on, from);
      return [
        dot(away, cross(y, z)) / whole,
        dot(away, cross(z, x)) / whole,
        dot(away, cross(x, y)) / whole,
      ];
    },
    looks: (on) => unit([dot(on, x), dot(on, y), dot(on, z)]),
  };
}

const pointAt = (points: Float32Array, index: number): Vector => [
  at(points, index * 3),
  at(points, index * 3 + 1),
  at(points, index * 3 + 2),
];

/** Something new in the place of a part, and the points of the part that it takes after. */
interface Other {
  readonly side: Side;
  readonly after: readonly number[];
}

/** The points of a part whose faces look more or less to where a side does. All of them, if there are none. */
function takesAfter(points: Float32Array, part: Uint32Array, { looks }: Side): readonly number[] {
  const near = new Set<number>();
  for (let face = 0; face < part.length; face += 3) {
    const corners = [at(part, face), at(part, face + 1), at(part, face + 2)];
    const [a, b, c] = corners.map((index) => pointAt(points, index));
    if (a && b && c && dot(unit(cross(less(b, a), less(c, a))), looks) > 0.5)
      for (const index of corners) near.add(index);
  }
  return near.size > 0 ? [...near] : [...new Set(part)];
}

const meanOf = (values: Accessor, of: readonly number[]): number[] => {
  const all = of.map((index) => values.getElement(index, []));
  return (all[0] ?? []).map(
    (_, axis) => all.reduce((sum, one) => sum + at(one, axis), 0) / all.length,
  );
};

/** What wears a picture needs its own corners for it: what is put in its place has only a colour. */
function hasPicture(primitive: Primitive): boolean {
  const material = primitive.getMaterial();
  return !!material?.getBaseColorTexture() && !material.getName().startsWith('Palette');
}

/** How different two colours of the same thing may be, from 0 to 1, for it to be of one. */
const sameColour = 0.16;
function isOfOneColour(primitive: Primitive, part: Uint32Array): boolean {
  const colour = primitive.getAttribute('COLOR_0');
  if (!colour) return true;
  const all = [...new Set(part)].map((index) => colour.getElement(index, []));
  return [0, 1, 2].every((axis) => {
    const channel = all.map((one) => at(one, axis));
    return Math.max(...channel) - Math.min(...channel) < sameColour;
  });
}

/** What a corner that is left says of what there was round it, in metres. */
const around = 0.45;
/** With fewer faces left than this part of them, a corner speaks for many others. */
const fewLeft = 0.5;
/**
 * A roof of tiles that is left with two faces has the colour of the tiles of its corners, and looks to where they did: it
 * was brown, and all of it was orange. Each corner that is left takes after what there was round it.
 */
function takeAfterAll(
  points: Float32Array,
  part: Uint32Array,
  left: Uint32Array,
): readonly { readonly index: number; readonly looks: Vector; readonly near: readonly number[] }[] {
  if (left.length > part.length * fewLeft) return [];
  const facesOf = (order: Uint32Array) =>
    Array.from({ length: order.length / 3 }, (_, face) => {
      const corners = [at(order, face * 3), at(order, face * 3 + 1), at(order, face * 3 + 2)];
      const [a, b, c] = corners.map((index) => pointAt(points, index));
      const looks = a && b && c ? cross(less(b, a), less(c, a)) : ([0, 0, 0] as const);
      return { corners, looks };
    });
  const looksOf = new Map<number, Vector>();
  for (const { corners, looks } of facesOf(left))
    for (const index of corners) {
      const [x, y, z] = looksOf.get(index) ?? [0, 0, 0];
      looksOf.set(index, [x + looks[0], y + looks[1], z + looks[2]]);
    }
  const before = facesOf(part);
  return [...looksOf].map(([index, sum]) => {
    const looks = unit(sum);
    const here = pointAt(points, index);
    const near = new Set<number>();
    for (const face of before) {
      if (dot(unit(face.looks), looks) < 0.3) continue;
      for (const corner of face.corners)
        if (Math.hypot(...less(pointAt(points, corner), here)) < around) near.add(corner);
    }
    return { index, looks, near: [...near] };
  });
}

/** Leaves a primitive as it is seen from afar: each one of its things with as few faces as it can have. */
export function redraw(document: Document, node: Node, primitive: Primitive, rules: Rules): void {
  const position = primitive.getAttribute('POSITION');
  if (!position) return;
  const points = pointsOnMap(node, position);
  const kept: number[] = [];
  const others: Other[] = [];
  /** The corners that speak for many, and what they say. */
  const heirs = new Map<number, { readonly looks: Vector; readonly near: readonly number[] }>();
  const wearsPicture = hasPicture(primitive);
  for (const order of byColour(primitive)) {
    for (const part of loosePartsOf({ points, order })) {
      const isPlain = !wearsPicture && isOfOneColour(primitive, part);
      const lighter = lighterOf(points, part, rules, isPlain);
      if (lighter?.kind === 'own') {
        for (const index of lighter.order) kept.push(index);
        for (const { index, ...heir } of takeAfterAll(points, part, lighter.order))
          heirs.set(index, heir);
      }
      if (lighter?.kind === 'other')
        for (const side of lighter.sides)
          others.push({ side, after: takesAfter(points, part, side) });
    }
  }
  if (kept.length + others.length === 0) {
    primitive.dispose();
    return;
  }
  const count = position.getCount();
  const back = backTo(node);
  const valueOf = (name: string, values: Accessor, { side, after }: Other, corner: Vector) => {
    if (name === 'POSITION') return back.place(corner);
    if (name === 'NORMAL') return back.looks(side.looks);
    // A dot of the palette is not between two others
    if (name.startsWith('TEXCOORD')) return values.getElement(at(after, 0), []);
    return meanOf(values, after);
  };
  for (const name of primitive.listSemantics()) {
    const values = primitive.getAttribute(name);
    if (!values) continue;
    const known = Array.from({ length: count }, (_, index) => {
      const heir = heirs.get(index);
      if (!heir || name === 'POSITION' || name.startsWith('TEXCOORD')) {
        return values.getElement(index, []);
      }
      if (name === 'NORMAL') return [...back.looks(heir.looks)];
      return heir.near.length > 0 ? meanOf(values, heir.near) : values.getElement(index, []);
    });
    const added = others.flatMap((other) =>
      other.side.corners.map((corner) => valueOf(name, values, other, corner)),
    );
    primitive.setAttribute(
      name,
      document
        .createAccessor()
        .setType(values.getType())
        .setArray(Float32Array.from([...known, ...added].flat()))
        .setBuffer(values.getBuffer()),
    );
  }
  const faces = others.flatMap((_, index) => {
    const first = count + index * 4;
    return [first, first + 1, first + 2, first, first + 2, first + 3];
  });
  primitive.setIndices(
    document
      .createAccessor()
      .setType('SCALAR')
      .setArray(new Uint32Array([...kept, ...faces]))
      .setBuffer(position.getBuffer()),
  );
  compactPrimitive(primitive);
}
