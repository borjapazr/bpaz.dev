import type { Document, Node, Primitive } from '@gltf-transform/core';
import type { InstancedMesh } from '@gltf-transform/extensions';
import { compactPrimitive } from '@gltf-transform/functions';

import {
  levelled,
  type Moved,
  moved,
  opened,
  type Paint,
  painted,
  type TakenAway,
  takenAway,
} from './amendments.ts';
import type { Ground } from './ground.ts';
import { heap } from './pile.ts';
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

/** And from the map to the place of a node, whatever its units are and wherever it looks. */
function fromMap(matrix: Matrix): (point: Point) => Point {
  const m = (row: number, column: number) => matrix[column * 4 + row] ?? 0;
  const minor = (row: number, column: number) => {
    const [r1, r2] = [(row + 1) % 3, (row + 2) % 3];
    const [c1, c2] = [(column + 1) % 3, (column + 2) % 3];
    return m(r1, c1) * m(r2, c2) - m(r1, c2) * m(r2, c1);
  };
  const size = m(0, 0) * minor(0, 0) + m(0, 1) * minor(0, 1) + m(0, 2) * minor(0, 2);
  return ([x, y, z]) => {
    const from = [x - m(0, 3), y - m(1, 3), z - m(2, 3)];
    const own = (axis: number) =>
      from.reduce((sum, value, row) => sum + value * minor(row, axis), 0) / size;
    return [own(0), own(1), own(2)];
  };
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

/** Which things of a merged mesh somebody chooses, and to which one each corner of its faces belongs. */
function choose(primitive: Primitive, matrix: Matrix, isChosen: (thing: Loose) => boolean) {
  const position = primitive.getAttribute('POSITION');
  if (!position) return { chosen: new Set<number>(), groups: [], order: [], points: [] };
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
  const chosen = new Set<number>();
  for (const [group, { low, high }] of rooms) {
    const [x = 0, y = 0, z = 0] = low;
    const [toX = 0, toY = 0, toZ = 0] = high;
    const middle: Point = [(x + toX) / 2, (y + toY) / 2, (z + toZ) / 2];
    if (isChosen({ middle, size: [toX - x, toY - y, toZ - z] })) chosen.add(group);
  }
  return { chosen, groups, order, points };
}

/** Takes out of a merged mesh the things that somebody chooses. Returns how many. */
function cut(primitive: Primitive, matrix: Matrix, isChosen: (thing: Loose) => boolean): number {
  const { chosen: gone, groups, order } = choose(primitive, matrix, isChosen);
  const indices = primitive.getIndices();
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
      const { madeOf } = rule;
      if (madeOf) {
        for (const primitive of mesh.listPrimitives()) {
          if (!madeOf.test(primitive.getMaterial()?.getName() ?? '')) continue;
          primitive.dispose();
          own++;
        }
        if (mesh.listPrimitives().length === 0) node.dispose();
        continue;
      }
      if (!rule.within) {
        node.dispose();
        own++;
        continue;
      }
      const copies = node.getExtension<InstancedMesh>('EXT_mesh_gpu_instancing');
      if (copies || rule.isOfMany) {
        if (copies && rule.isOfMany) {
          const matrix = node.getWorldMatrix();
          own += keepCopies(copies, (place) => !isThere(rule, toMap(matrix, place)));
          if (copies.getAttribute('TRANSLATION')?.getCount() === 0) node.dispose();
        }
        continue;
      }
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

/** The faces that closed an opening go, and its jambs, that look to another side, stay. */
export function openWalls(document: Document, file: string): number {
  let count = 0;
  for (const { name, within, between, looks } of opened.filter((one) => one.file === file)) {
    let own = 0;
    for (const node of document.getRoot().listNodes()) {
      if (!name.test(node.getName()) || node.getExtension('EXT_mesh_gpu_instancing')) continue;
      for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
        const { order, points } = choose(primitive, node.getWorldMatrix(), () => false);
        const kept: number[] = [];
        for (let first = 0; first + 2 < order.length; first += 3) {
          const face = order.slice(first, first + 3);
          const corners = face.map((index) => points[index] ?? ([0, 0, 0] as const));
          const isThereToo = corners.every(
            ([x, y, z]) => distanceTo(within, x, z) <= 0 && y >= between[0] && y <= between[1],
          );
          const [one, two, three] = corners;
          if (!one || !two || !three) continue;
          const [a, b] = [two, three].map((corner) =>
            corner.map((value, axis) => value - (one[axis] ?? 0)),
          );
          const [ax = 0, ay = 0, az = 0] = a ?? [];
          const [bx = 0, by = 0, bz = 0] = b ?? [];
          const normal = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx] as const;
          const facing =
            Math.abs(normal[0] * looks[0] + normal[2] * looks[1]) / (Math.hypot(...normal) || 1);
          if (isThereToo && facing > 0.95) own++;
          else kept.push(...face);
        }
        if (kept.length === order.length) continue;
        const buffer = document.getRoot().listBuffers()[0] ?? null;
        primitive.setIndices(
          document
            .createAccessor()
            .setType('SCALAR')
            .setArray(new Uint32Array(kept))
            .setBuffer(buffer),
        );
        compactPrimitive(primitive);
      }
    }
    if (own === 0) throw new Error(`Nothing to open: ${file}, ${name}`);
    count += own;
  }
  return count;
}

/** Of something that is many times the same, the copies that stay. Says how many have gone. */
function keepCopies(
  copies: InstancedMesh,
  stays: (place: Point, index: number) => boolean,
): number {
  const places = copies.getAttribute('TRANSLATION');
  if (!places) return 0;
  const all = Array.from({ length: places.getCount() }, (_, index) => index);
  const kept = all.filter((index) => {
    const [x = 0, y = 0, z = 0] = places.getElement(index, []);
    return stays([x, y, z], index);
  });
  if (kept.length === all.length) return 0;
  for (const semantic of copies.listSemantics()) {
    const attribute = copies.getAttribute(semantic);
    const array = attribute?.getArray();
    if (!attribute || !array) continue;
    const size = attribute.getElementSize();
    const values = kept.flatMap((index) =>
      Array.from(array.slice(index * size, (index + 1) * size)),
    );
    attribute.setArray(new Float32Array(values));
  }
  return all.length - kept.length;
}

/** And the ones that go somewhere else. They look where they did. */
function moveCopies(copies: InstancedMesh, matrix: Matrix, rule: Moved): number {
  const places = copies.getAttribute('TRANSLATION');
  const back = fromMap(matrix);
  const [east, south] = [rule.to[0] - rule.from[0], rule.to[1] - rule.from[1]];
  let count = 0;
  for (let index = 0; index < (places?.getCount() ?? 0); index++) {
    const [x = 0, y = 0, z = 0] = places?.getElement(index, []) ?? [];
    const place = toMap(matrix, [x, y, z]);
    if (!isThere(rule, place)) continue;
    places?.setElement(index, [...back([place[0] + east, place[1], place[2] + south])]);
    count++;
  }
  return count;
}

/** And the ones of a heap, one over another again on the ground that there is where they go. */
function pileCopies(copies: InstancedMesh, matrix: Matrix, rule: Moved, ground: Ground): number {
  const places = copies.getAttribute('TRANSLATION');
  const back = fromMap(matrix);
  let count = 0;
  keepCopies(copies, (place, index) => {
    if (!isThere(rule, toMap(matrix, place))) return true;
    const stone = heap[count];
    if (!stone) return false;
    const [x, z] = [rule.to[0] + stone.east, rule.to[1] + stone.south];
    places?.setElement(index, [...back([x, (ground.at(x, z) ?? 0) + stone.high, z])]);
    count++;
    return true;
  });
  return count;
}

/** What was well made and badly placed goes to its place. Its light is baked later, where it is now. */
export function moveThings(document: Document, file: string, ground: Ground): number {
  let count = 0;
  for (const rule of moved.filter((one) => one.file === file)) {
    const { from, to, turn = 0, up = 0 } = rule;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const turned = (x: number, z: number) => [x * cos + z * sin, z * cos - x * sin] as const;
    let own = 0;
    for (const node of document.getRoot().listNodes()) {
      const copies = node.getExtension<InstancedMesh>('EXT_mesh_gpu_instancing');
      if (!rule.name.test(node.getName()) || (copies !== null) !== (rule.isOfMany ?? false))
        continue;
      const matrix = node.getWorldMatrix();
      if (copies) {
        own += rule.isPiled
          ? pileCopies(copies, matrix, rule, ground)
          : moveCopies(copies, matrix, rule);
        continue;
      }
      const back = fromMap(matrix);
      for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
        const [position, normal] = ['POSITION', 'NORMAL'].map((name) =>
          primitive.getAttribute(name),
        );
        const { chosen, groups, points } = choose(primitive, matrix, ({ middle }) =>
          isThere(rule, middle),
        );
        own += chosen.size;
        for (const [corner, group] of groups.entries()) {
          if (!chosen.has(group) || !position) continue;
          const [x, y, z] = points[corner] ?? [0, 0, 0];
          const [east, south] = turned(x - from[0], z - from[1]);
          position.setElement(corner, [...back([to[0] + east, y + up, to[1] + south])]);
          if (!normal) continue;
          // Where it looks turns with it: as the point that is one metre away from its face
          const [nx = 0, ny = 1, nz = 0] = normal.getElement(corner, []);
          const [ax, , az] = toMap(matrix, [0, 0, 0]);
          const [bx, by, bz] = toMap(matrix, [nx, ny, nz]);
          const [looksEast, looksSouth] = turned(bx - ax, bz - az);
          const looks = back([ax + looksEast, by, az + looksSouth]);
          const size = Math.hypot(...looks) || 1;
          normal.setElement(
            corner,
            looks.map((value) => value / size),
          );
        }
      }
    }
    if (own === 0) throw new Error(`Nothing to move: ${JSON.stringify(rule)}`);
    count += own;
  }
  return count;
}

/** Grass, trees, rocks and the hydrangeas of the village. */
const plants = /^(?:hierba|árboles|rocas|vida da aldea)$/;
const grows: ReadonlySet<Paint> = new Set(['grass', 'lawn']);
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
    painted.some(({ where, with: paint }) => !grows.has(paint) && distanceTo(where, x, z) < 0.25);
  return keepCopies(instances, ([x, y, z], index) => {
    const [east, , south] = toMap(matrix, [x, y, z]);
    if (isPlant && isInTheWay(east, south)) return false;
    if (isFarAway && isLevelled(east, south)) return false;
    places.setElement(index, [x, y + raised(east, south), z]);
    return true;
  });
}
