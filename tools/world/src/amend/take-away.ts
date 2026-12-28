import type { Document, Node, Primitive } from '@gltf-transform/core';
import type { InstancedMesh } from '@gltf-transform/extensions';
import { compactPrimitive } from '@gltf-transform/functions';

import { levelled, painted, type TakenAway, takenAway } from './amendments.ts';
import { distanceTo } from './shapes.ts';

type Point = readonly [x: number, y: number, z: number];
type Matrix = readonly number[];

/** From the place of a node to the map. */
export function toMap(matrix: Matrix, [x, y, z]: Point): Point {
  const m = (index: number) => matrix[index] ?? 0;
  return [
    m(0) * x + m(4) * y + m(8) * z + m(12),
    m(1) * x + m(5) * y + m(9) * z + m(13),
    m(2) * x + m(6) * y + m(10) * z + m(14),
  ];
}

/** Which corners belong to the same thing: everything that touches, touches at the same points. */
function groupsOf(points: readonly Point[], order: readonly number[]): readonly number[] {
  const parents = points.map((_, index) => index);
  const rootOf = (index: number): number => {
    let root = index;
    while (parents[root] !== root) root = parents[root] ?? root;
    for (let step = index; step !== root;) {
      const next = parents[step] ?? root;
      parents[step] = root;
      step = next;
    }
    return root;
  };
  const known = new Map<string, number>();
  for (const [index, point] of points.entries()) {
    const key = point.map((value) => Math.round(value * 2000)).join(',');
    const other = known.get(key);
    if (other === undefined) known.set(key, index);
    else parents[rootOf(index)] = rootOf(other);
  }
  for (let first = 0; first + 2 < order.length; first += 3) {
    const [a = 0, b = 0, c = 0] = order.slice(first, first + 3);
    parents[rootOf(b)] = rootOf(a);
    parents[rootOf(c)] = rootOf(a);
  }
  return points.map((_, index) => rootOf(index));
}

function isThere({ within, between }: TakenAway, [x, y, z]: Point): boolean {
  if (within && distanceTo(within, x, z) > 0) return false;
  return !between || (y >= between[0] && y <= between[1]);
}

/** Something of a merged mesh that touches nothing else. */
export interface Loose {
  readonly middle: Point;
  readonly size: Point;
}

/** Takes out of a merged mesh the things that somebody chooses. Returns how many. */
function cut(primitive: Primitive, matrix: Matrix, isChosen: (thing: Loose) => boolean): number {
  const position = primitive.getAttribute('POSITION');
  if (!position) return 0;
  const points = Array.from({ length: position.getCount() }, (_, index): Point => {
    const [x = 0, y = 0, z = 0] = position.getElement(index, []);
    return toMap(matrix, [x, y, z]);
  });
  const indices = primitive.getIndices();
  const order = Array.from({ length: indices?.getCount() ?? points.length }, (_, index) =>
    indices ? indices.getScalar(index) : index,
  );
  const groups = groupsOf(points, order);
  const rooms = new Map<number, { low: number[]; high: number[] }>();
  for (const [index, group] of groups.entries()) {
    const room = rooms.get(group) ?? { low: [1e9, 1e9, 1e9], high: [-1e9, -1e9, -1e9] };
    for (const axis of [0, 1, 2] as const) {
      const value = points[index]?.[axis] ?? 0;
      room.low[axis] = Math.min(room.low[axis] ?? 0, value);
      room.high[axis] = Math.max(room.high[axis] ?? 0, value);
    }
    rooms.set(group, room);
  }
  const gone = new Set<number>();
  for (const [group, { low, high }] of rooms) {
    const [x = 0, y = 0, z = 0] = low;
    const [toX = 0, toY = 0, toZ = 0] = high;
    const middle: Point = [(x + toX) / 2, (y + toY) / 2, (z + toZ) / 2];
    if (isChosen({ middle, size: [toX - x, toY - y, toZ - z] })) gone.add(group);
  }
  if (gone.size === 0) return 0;
  const kept: number[] = [];
  for (let first = 0; first + 2 < order.length; first += 3) {
    if (!gone.has(groups[order[first] ?? 0] ?? -1)) kept.push(...order.slice(first, first + 3));
  }
  if (kept.length === 0) {
    primitive.dispose();
    return gone.size;
  }
  const array = new Uint32Array(kept);
  if (indices) indices.setArray(array);
  else return 0;
  compactPrimitive(primitive);
  return gone.size;
}

/** The same in every mesh of a piece. */
export function takeGroups(document: Document, isChosen: (thing: Loose) => boolean): number {
  let count = 0;
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh || node.getExtension('EXT_mesh_gpu_instancing')) continue;
    for (const primitive of mesh.listPrimitives()) {
      count += cut(primitive, node.getWorldMatrix(), isChosen);
    }
    if (mesh.listPrimitives().length === 0) node.dispose();
  }
  return count;
}

/** Everything in the list that belongs to this file. */
export function takeAway(document: Document, file: string): number {
  let count = 0;
  for (const rule of takenAway.filter((one) => one.file === file)) {
    let own = 0;
    for (const node of document.getRoot().listNodes()) {
      const mesh = node.getMesh();
      if (!mesh || !rule.name.test(node.getName())) continue;
      if (!rule.within) {
        node.dispose();
        own++;
        continue;
      }
      if (node.getExtension('EXT_mesh_gpu_instancing')) continue;
      for (const primitive of mesh.listPrimitives()) {
        own += cut(primitive, node.getWorldMatrix(), ({ middle }) => isThere(rule, middle));
      }
      if (mesh.listPrimitives().length === 0) node.dispose();
    }
    // A rule that finds nothing is a mistake: the piece has changed, or the place is wrong
    if (own === 0) throw new Error(`Nothing to take away: ${JSON.stringify(rule)}`);
    count += own;
  }
  return count;
}

/** Grass, trees, rocks and the hydrangeas of the village. */
const plants = /^(?:hierba|árboles|rocas|vida da aldea)$/;
/** Hedges, but also the houses that are far away: they only go when a digger comes. */
const farAway = /^lejanía$/;

const isLevelled = (x: number, z: number) =>
  levelled.some(({ where }) => distanceTo(where, x, z) < 0.2);

interface Works {
  /** What the ground has gone up there. Less than zero, if it has been dug. */
  readonly raised: (x: number, z: number) => number;
  readonly isWet: (x: number, z: number) => boolean;
}

/** Nothing grows on a car park. And what stands on ground that has moved, moves with it. */
export function movePlants(node: Node, { raised, isWet }: Works): number {
  const instances = node.getExtension<InstancedMesh>('EXT_mesh_gpu_instancing');
  const places = instances?.getAttribute('TRANSLATION');
  if (!instances || !places) return 0;
  const matrix = node.getWorldMatrix();
  const isPlant = plants.test(node.getName());
  const isFarAway = farAway.test(node.getName());
  const isInTheWay = (x: number, z: number) =>
    isWet(x, z) ||
    isLevelled(x, z) ||
    painted.some(({ where, with: paint }) => paint !== 'grass' && distanceTo(where, x, z) < 0.25);
  const kept: number[] = [];
  for (let index = 0; index < places.getCount(); index++) {
    const [x = 0, y = 0, z = 0] = places.getElement(index, []);
    const [east, , south] = toMap(matrix, [x, y, z]);
    if (isPlant && isInTheWay(east, south)) continue;
    if (isFarAway && isLevelled(east, south)) continue;
    kept.push(index);
    places.setElement(index, [x, y + raised(east, south), z]);
  }
  const gone = places.getCount() - kept.length;
  if (gone === 0) return 0;
  for (const semantic of instances.listSemantics()) {
    const attribute = instances.getAttribute(semantic);
    const array = attribute?.getArray();
    if (!attribute || !array) continue;
    const size = attribute.getElementSize();
    const values = kept.flatMap((index) =>
      Array.from(array.slice(index * size, (index + 1) * size)),
    );
    attribute.setArray(new Float32Array(values));
  }
  return gone;
}
