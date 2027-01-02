/**
 * How a face loses points. An eyebrow, a beard or the white of an eye are paint on the points of a head: whoever only looks at
 * its shape takes away the ones of a flat cheek, where the beard ended, and leaves a stain. Here the colour of a point counts
 * as much as its place.
 */
import type { Primitive } from '@gltf-transform/core';
import { compactPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';

import { loosePartsOf } from './lighten.ts';

export interface PaintedLooks {
  /** How many of its faces are left, from 0 to 1. */
  readonly ratio: number;
  /** How much a change of colour counts, next to one of shape as big as the whole of it. */
  readonly paint: number;
}

/** It always gets to its ratio: what rules is how many there are, and the worst that it may do is a lot. */
const anyError = 1;
/** An iris, its pupil and the light in it are round with so few that they have none to lose: without two they are squares. */
const fewFaces = 24;
/** What is a millimetre apart is one thing for a town. In an eye there are three of them. */
const closely = 20;
/** As it is seen, and not as light is added: between two dark browns there is a difference too. */
const seen = (light: number) => Math.max(0, light) ** (1 / 2.2);

const isSmall = (part: Uint32Array) => part.length <= fewFaces * 3;

/** Takes away the faces that are missed the least, by their shape and by their paint. */
export function lightenPainted(primitive: Primitive, { ratio, paint }: PaintedLooks): void {
  const [place, colour, order] = [
    primitive.getAttribute('POSITION'),
    primitive.getAttribute('COLOR_0'),
    primitive.getIndices(),
  ];
  if (!place || !colour || !order) throw new Error('Only what is painted is lightened like this');
  const count = place.getCount();
  const [points, colours] = [new Float32Array(count * 3), new Float32Array(count * 3)];
  for (let index = 0; index < count; index++) {
    points.set(place.getElement(index, []).slice(0, 3), index * 3);
    colours.set(colour.getElement(index, []).slice(0, 3).map(seen), index * 3);
  }
  const before = new Uint32Array(order.getArray() ?? []);
  const parts = loosePartsOf({ points: points.map((value) => value * closely), order: before });
  const small = parts.filter(isSmall).flatMap((part) => Array.from(part));
  const large = parts.filter((part) => !isSmall(part)).flatMap((part) => Array.from(part));
  const left = Math.max(3, Math.round((before.length * ratio - small.length) / 3) * 3);
  const weights = [paint, paint, paint];
  const [after] = MeshoptSimplifier.simplifyWithAttributes(
    ...([new Uint32Array(large), points, 3, colours, 3, weights, null, left, anyError] as const),
  );
  order.setArray(new Uint32Array([...after, ...small]));
  compactPrimitive(primitive);
}
