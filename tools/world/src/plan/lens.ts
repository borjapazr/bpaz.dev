import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { array, number, object } from 'zod';

import { sheet, sheets } from '../../../../apps/web/src/blueprint/domain/sheet.ts';
import { at, dot, less, type OnSheet, type Vector } from './vector.ts';

export const root = path.join(import.meta.dirname, '../../../..');
const camera = object({ matrix: array(number()), projection: array(number()) }).parse(
  JSON.parse(await readFile(path.join(root, 'art/world/home-camera.json'), 'utf8')),
);

/** The two sheets of the country, one next to the other. */
export const whole = { width: sheets.east.to, height: sheet.height } as const;

// The columns of the matrix are where the camera looks, and the last one, where it is
const column = (index: number): Vector => [
  at(camera.matrix, index * 4),
  at(camera.matrix, index * 4 + 1),
  at(camera.matrix, index * 4 + 2),
];
const [right, up, back] = [column(0), column(1), column(2)];
export const eye = column(3);
const lens = { x: at(camera.projection, 0), y: at(camera.projection, 5) };
const shift = { x: at(camera.projection, 8), y: at(camera.projection, 9) };

/** Where a point of the map falls on the plan, and how far it is from who looks. */
export function seenAt(point: Vector): { readonly at: OnSheet; readonly deep: number } {
  const from = less(point, eye);
  const deep = -dot(from, back);
  const x = (dot(from, right) * lens.x) / deep - shift.x;
  const y = (dot(from, up) * lens.y) / deep - shift.y;
  return { at: [((x + 1) / 2) * whole.width, ((1 - y) / 2) * whole.height], deep };
}
