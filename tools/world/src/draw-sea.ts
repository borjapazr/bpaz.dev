/**
 * Draws what there is on the open sea at the left of the plan, that only a big screen gets to see: fishing boats, launches
 * and mussel rafts. They are the ones of the map, in the same places (`offshore` in `@bpaz/map-data`), seen from the camera
 * of the plan and with its same strokes: the edges that can be seen, and nothing else. The lines of depth go on outwards from the last one that was drawn.
 *
 * Usage: `node tools/world/src/draw-sea.ts`. It writes `apps/web/public/blueprint/sea.strokes`, always the same.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { deflateRawSync, inflateRawSync } from 'node:zlib';

import { type Offshore, offshore } from '@bpaz/map-data';
import { type Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { array, number, object } from 'zod';

import { sheet, sheets } from '../../../apps/web/src/blueprint/domain/sheet.ts';
import { decodeStrokes } from '../../../apps/web/src/blueprint/domain/strokes.ts';

type Vector = readonly [number, number, number];
type Triangle = readonly [Vector, Vector, Vector];
type OnSheet = readonly [x: number, y: number];
interface Stroke {
  readonly points: readonly OnSheet[];
  readonly darkness: number;
}

const root = path.join(import.meta.dirname, '../../..');
const drawings = path.join(root, 'apps/web/public/blueprint');
const cameraSchema = object({ matrix: array(number()), projection: array(number()) });
const camera = cameraSchema.parse(
  JSON.parse(await readFile(path.join(root, 'art/world/home-camera.json'), 'utf8')),
);

const less = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vector, b: Vector): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** A vector, asking for each of its three numbers. */
const vector = (of: (axis: number) => number): Vector => [of(0), of(1), of(2)];
const unit = (a: Vector): Vector => {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};
const between = (a: Vector, b: Vector, amount: number): Vector => [
  a[0] + (b[0] - a[0]) * amount,
  a[1] + (b[1] - a[1]) * amount,
  a[2] + (b[2] - a[2]) * amount,
];

// The camera of the plan. Its columns are where it looks, and its last one, where it is
const at = (list: readonly number[], index: number) => list[index] ?? 0;
const column = (index: number): Vector => [
  at(camera.matrix, index * 4),
  at(camera.matrix, index * 4 + 1),
  at(camera.matrix, index * 4 + 2),
];
const [right, up, back, eye] = [column(0), column(1), column(2), column(3)];
const lens = { x: at(camera.projection, 0), y: at(camera.projection, 5) };
const shift = { x: at(camera.projection, 8), y: at(camera.projection, 9) };
const whole = { width: sheets.east.to, height: sheet.height };

function onSheet(point: Vector): OnSheet {
  const from = less(point, eye);
  const deep = -dot(from, back);
  const x = (dot(from, right) * lens.x) / deep - shift.x;
  const y = (dot(from, up) * lens.y) / deep - shift.y;
  return [((x + 1) / 2) * whole.width, ((1 - y) / 2) * whole.height];
}

// ---- What floats

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
await MeshoptDecoder.ready;

function trianglesOf(document: Document, name: string): Triangle[] {
  const node = document
    .getRoot()
    .listNodes()
    .find((one) => one.getName() === name);
  const matrix = node?.getWorldMatrix();
  const mesh = node?.getMesh();
  if (!matrix || !mesh) throw new Error(`There is no ${name}`);
  return mesh.listPrimitives().flatMap((primitive) => {
    const positions = primitive.getAttribute('POSITION');
    const indices = primitive.getIndices();
    if (!positions || !indices) return [];
    const corner = (index: number): Vector => {
      const [x = 0, y = 0, z = 0] = positions.getElement(indices.getScalar(index), []);
      return vector(
        (axis) =>
          at(matrix, axis) * x +
          at(matrix, axis + 4) * y +
          at(matrix, axis + 8) * z +
          at(matrix, axis + 12),
      );
    };
    return Array.from({ length: indices.getCount() / 3 }, (_, index): Triangle => [
      corner(index * 3),
      corner(index * 3 + 1),
      corner(index * 3 + 2),
    ]);
  });
}

const world = path.join(root, 'apps/web/public/world');
const [boats, others] = await Promise.all([
  io.read(path.join(world, 'boats.glb')),
  io.read(path.join(world, 'offshore.glb')),
]);
const models = {
  trawler: trianglesOf(boats, 'move_trawler'),
  launch: trianglesOf(boats, 'move_launch'),
  raft: trianglesOf(others, 'move_raft'),
} as const;

function place(model: readonly Triangle[], { x, z, turn }: Offshore): Triangle[] {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const move = ([a, b, c]: Vector): Vector => [x + a * cos + c * sin, b, z - a * sin + c * cos];
  return model.map(([a, b, c]) => [move(a), move(b), move(c)]);
}

/** The sheet ends before the sea does: the ones of the horizon are only on the map. */
const drawn = offshore.filter(({ x, z }) => onSheet([x, 0, z])[1] > 70);

// ---- What can be seen of it

/** Two faces that make a corner sharper than this have an edge between them. */
const sharp = Math.cos((26 * Math.PI) / 180);
const key = (point: Vector) => point.map((value) => Math.round(value * 500)).join(' ');

interface Edge {
  readonly from: Vector;
  readonly to: Vector;
  readonly normals: Vector[];
}

/** The edges that somebody would draw: corners, ends, and where the shape turns away. The ones under the water, no. */
function edgesOf(triangles: readonly Triangle[]): Edge[] {
  const edges = new Map<string, Edge>();
  for (const [a, b, c] of triangles) {
    const normal = unit(cross(less(b, a), less(c, a)));
    for (const [from, to] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      const [one, other] = [key(from), key(to)];
      if (one === other) continue;
      const name = one < other ? `${one}|${other}` : `${other}|${one}`;
      const known = edges.get(name);
      if (known) known.normals.push(normal);
      else edges.set(name, { from, to, normals: [normal] });
    }
  }
  return [...edges.values()].filter(({ from, to, normals }) => {
    if (Math.max(from[1], to[1]) < 0.02) return false;
    const [first, second] = normals;
    if (!first || !second) return true;
    const looks = (normal: Vector) => dot(normal, less(eye, from)) > 0;
    if (!looks(first) && !looks(second)) return false;
    return looks(first) !== looks(second) || dot(first, second) < sharp;
  });
}

function isHidden(point: Vector, triangles: readonly Triangle[]): boolean {
  const way = less(eye, point);
  return triangles.some(([a, b, c]) => {
    const [side, other] = [less(b, a), less(c, a)];
    const p = cross(way, other);
    const area = dot(side, p);
    if (Math.abs(area) < 1e-12) return false;
    const from = less(point, a);
    const u = dot(from, p) / area;
    if (u < 0 || u > 1) return false;
    const q = cross(from, side);
    const v = dot(way, q) / area;
    if (v < 0 || u + v > 1) return false;
    // A bit away from itself: an edge does not hide behind its own faces
    return dot(other, q) / area > 0.0009;
  });
}

/** The parts of an edge that nothing covers. */
function seenOf({ from, to }: Edge, triangles: readonly Triangle[]): OnSheet[][] {
  const [start, end] = [onSheet(from), onSheet(to)];
  const steps = Math.max(2, Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]) / 1.2));
  const parts: OnSheet[][] = [];
  let part: OnSheet[] = [];
  for (let step = 0; step <= steps; step++) {
    const point = between(from, to, step / steps);
    const isSeen = point[1] > -0.02 && !isHidden(point, triangles);
    if (isSeen) part.push(onSheet(point));
    if ((!isSeen || step === steps) && part.length > 1) parts.push(part);
    if (!isSeen) part = [];
  }
  return parts.map((points) => [points[0], points.at(-1)].filter((point) => point !== undefined));
}

/** What the water does around something that floats: two broken ellipses, as the ones of the buoys. */
function ripples({ x, z }: Offshore, size: number): OnSheet[][] {
  const arcs = [
    [1.05, 0.5, 2.5],
    [1.32, 0.9, 1.9],
    [1.05, 3.5, 4.4],
  ] as const;
  return arcs.map(([far, start, end]) =>
    Array.from({ length: 13 }, (_, index) => {
      const angle = start + ((end - start) * index) / 12;
      return onSheet([x + Math.cos(angle) * size * far, 0, z + Math.sin(angle) * size * far]);
    }),
  );
}

// ---- The bottom of the sea

const home = decodeStrokes(inflateRawSync(await readFile(path.join(drawings, 'home.strokes'))));
const strokeAt = (index: number): OnSheet[] => {
  const first = home.start[index] ?? 0;
  return Array.from({ length: home.size[index] ?? 0 }, (_, point) => [
    home.points[(first + point) * 2] ?? 0,
    home.points[(first + point) * 2 + 1] ?? 0,
  ]);
};

/** The last line of depth that the plan has, from north to south: at each height, what is farthest out at sea. */
function lastDepth(): OnSheet[] {
  const lines = Array.from({ length: home.count }, (_, index) => index)
    .filter((index) => (home.length[index] ?? 0) > 150)
    .map(strokeAt);
  const step = 12;
  const outermost = Array.from({ length: 62 }, (_, index) => {
    const y = 236 + index * step;
    const crossed = lines.flatMap((points) =>
      points.flatMap(([x, pointY], point) => {
        const [nextX, nextY] = points[point + 1] ?? [x, pointY];
        const isCrossed = (pointY - y) * (nextY - y) < 0;
        return isCrossed ? [x + ((nextX - x) * (y - pointY)) / (nextY - pointY)] : [];
      }),
    );
    return [Math.min(...crossed), y] as const;
  }).filter(([x]) => Number.isFinite(x));
  // Where one line ends and another one begins there is a step, and a coast has none
  return outermost.map(([, y], index) => {
    const near = outermost.slice(Math.max(0, index - 2), index + 3);
    return [near.reduce((sum, [x]) => sum + x, 0) / near.length, y];
  });
}

/** The same coast, seen by who goes away from it: wider each time. What floats is over it, and covers it. */
function depths(): OnSheet[][] {
  const coast = lastDepth();
  const isUnderSomething = ([x, y]: OnSheet) =>
    drawn.some(({ kind, x: east, z: south }) => {
      const [spotX, spotY] = onSheet([east, 0, south]);
      const [wide, high] = kind === 'raft' ? [70, 36] : [48, 34];
      return Math.hypot((x - spotX) / wide, (y - spotY + 4) / high) < 1;
    });
  return [175, 390, 650, 960, 1330].flatMap((away, turn) => {
    const parts: OnSheet[][] = [[]];
    for (const [index, [x, y]] of coast.entries()) {
      const wave = Math.sin(index / 5.5 + turn * 1.7) * 11 + Math.sin(index / 2.3 + turn) * 4;
      // Far away what a coast does is hardly noticed
      const point: OnSheet = [
        430 + (x - 430) * (1 - turn * 0.13) - away + wave,
        500 + (y - 500) * (1.12 + turn * 0.07),
      ];
      if (point[1] < 60 || point[1] > 990 || isUnderSomething(point)) parts.push([]);
      else parts.at(-1)?.push(point);
    }
    return parts.filter((points) => points.length > 2);
  });
}

// ---- The file

/** As `decodeStrokes` reads it: differences between points, in half units. */
function encode(strokes: readonly Stroke[]): Uint8Array {
  const bytes: number[] = [];
  const write = (value: number): void => {
    let rest = value < 0 ? -value * 2 - 1 : value * 2;
    while (rest > 127) {
      bytes.push((rest & 127) | 128);
      rest >>>= 7;
    }
    bytes.push(rest);
  };
  let [x, y] = [0, 0];
  for (const { points, darkness } of strokes) {
    write(points.length);
    write(darkness);
    for (const [nextX, nextY] of points) {
      const [toX, toY] = [Math.round(nextX * 2), Math.round(nextY * 2)];
      write(toX - x);
      write(toY - y);
      [x, y] = [toX, toY];
    }
  }
  return Uint8Array.from(bytes);
}

const long = (points: readonly OnSheet[]): number =>
  points.reduce((sum, [x, y], index) => {
    const [beforeX, beforeY] = points[index - 1] ?? [x, y];
    return sum + Math.hypot(x - beforeX, y - beforeY);
  }, 0);

const strokesOf = (lines: readonly OnSheet[][], darkness: number): Stroke[] =>
  lines.map((points) => ({ points, darkness }));
const strokes = strokesOf(depths(), 2);
for (const one of drawn) {
  const triangles = place(models[one.kind], one);
  const seen = edgesOf(triangles).flatMap((edge) => seenOf(edge, triangles));
  strokes.push(...strokesOf(seen, one.kind === 'raft' ? 3 : 4));
  strokes.push(...strokesOf(ripples(one, { raft: 2.8, trawler: 2.6, launch: 1.6 }[one.kind]), 2));
}
const worthDrawing = strokes.filter(({ points }) => long(points) > 1.4);

const packed = deflateRawSync(encode(worthDrawing), { level: 9 });
await writeFile(path.join(drawings, 'sea.strokes'), packed);
console.warn(`${worthDrawing.length} strokes, ${Math.round(packed.length / 1024)} KB`);
