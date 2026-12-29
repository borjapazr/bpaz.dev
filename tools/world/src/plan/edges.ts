import type { DepthCanvas } from './canvas.ts';
import { eye, seenAt } from './lens.ts';
import type { Thing } from './read-map.ts';
import { at, between, cross, dot, far, less, type OnSheet, unit, type Vector } from './vector.ts';

/** Two faces that make a corner sharper than this have an edge between them. */
const sharp = Math.cos((32 * Math.PI) / 180);
export type EdgeKind = 'end' | 'corner' | 'colour';
export interface Face {
  readonly normal: Vector;
  readonly colour: string;
}
interface Edge {
  readonly from: Vector;
  readonly to: Vector;
  readonly faces: Face[];
}

const key = (point: Vector) => point.map((value) => Math.round(value * 400)).join(' ');

export interface EdgeLine {
  readonly from: Vector;
  readonly to: Vector;
  readonly kind: EdgeKind;
  /** The faces at its sides, of the ones that can be seen. */
  readonly faces: readonly Face[];
}

/** The edges that somebody would draw: where the shape turns away, its corners, and where its colour changes. */
export function edgesOf({ points, triangles, colours }: Thing): EdgeLine[] {
  const names = points.map(key);
  const edges = new Map<string, Edge>();
  for (const corners of triangles) {
    const [a, b, c] = corners.map((index) => points[index]);
    if (!a || !b || !c) continue;
    const across = cross(less(b, a), less(c, a));
    if (Math.hypot(...across) < 1e-9) continue;
    const face = { normal: unit(across), colour: colours[corners[0]] ?? '' };
    for (const turn of [0, 1, 2]) {
      const [first, second] = [at(corners, turn), at(corners, (turn + 1) % 3)];
      const [from, to] = [points[first], points[second]];
      const [one, other] = [names[first] ?? '', names[second] ?? ''];
      if (one === other) continue;
      const name = one < other ? `${one}|${other}` : `${other}|${one}`;
      const known = edges.get(name);
      if (known) known.faces.push(face);
      else if (from && to) edges.set(name, { from, to, faces: [face] });
    }
  }
  return [...edges.values()].flatMap(({ from, to, faces }) => {
    const seen = faces.filter(({ normal }) => dot(normal, less(eye, from)) > 0);
    const kind = kindOf(seen);
    return kind ? [{ from, to, kind, faces: seen }] : [];
  });
}

/** What an edge is, from the faces at its sides that look at us. */
function kindOf([first, second]: readonly Face[]): EdgeKind | null {
  if (!first) return null;
  if (!second) return 'end';
  if (dot(first.normal, second.normal) < sharp) return 'corner';
  return first.colour === second.colour ? null : 'colour';
}

/** The parts of an edge that nothing covers. */
export function seenOf(from: Vector, to: Vector, canvas: DepthCanvas): Stretch[] {
  const [start, end] = [seenAt(from), seenAt(to)];
  if (start.deep < 1 || end.deep < 1) return [];
  const steps = Math.max(2, Math.ceil(far(start.at, end.at) / 0.7));
  const parts: Stretch[] = [];
  let began: OnSheet | null = null;
  let last: OnSheet | null = null;
  for (let step = 0; step <= steps; step++) {
    const { at: point, deep } = seenAt(between(from, to, step / steps));
    const isSeen = canvas.shows(point[0], point[1], 1 / deep);
    if (isSeen) {
      began ??= point;
      last = point;
    }
    if ((!isSeen || step === steps) && began && last) {
      if (far(began, last) > 0.3) parts.push([began, last]);
      began = last = null;
    }
  }
  return parts;
}

export type Stretch = readonly [OnSheet, OnSheet];
/** Two stretches that make more of a corner than this are two strokes. In radians. */
const mostBend = 0.62;

/** Two ends as near as this are the same one. */
const near = ([x, y]: OnSheet): string => `${Math.round(x * 3)} ${Math.round(y * 3)}`;

/** Short edges in a row are one stroke of the hand: an arch, the edge of a dish, the kerb of a street. */
export function joinStretches(stretches: readonly Stretch[]): OnSheet[][] {
  const ends = new Map<string, number[]>();
  for (const [index, stretch] of stretches.entries())
    for (const point of stretch) {
      const name = near(point);
      const list = ends.get(name);
      if (list) list.push(index);
      else ends.set(name, [index]);
    }
  const used = new Uint8Array(stretches.length);
  const goOn = (line: OnSheet[]): void => {
    for (;;) {
      const [before, last] = [line.at(-2), line.at(-1)];
      if (!before || !last) return;
      const way = Math.atan2(last[1] - before[1], last[0] - before[0]);
      let best: { index: number; to: OnSheet; bend: number } | null = null;
      for (const index of ends.get(near(last)) ?? []) {
        const stretch = stretches[index];
        if (used[index] || !stretch) continue;
        const [from, to] =
          far(stretch[0], last) < far(stretch[1], last) ? stretch : [stretch[1], stretch[0]];
        const turn = Math.atan2(to[1] - from[1], to[0] - from[0]) - way;
        const bend = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
        if (bend < mostBend && (!best || bend < best.bend)) best = { index, to, bend };
      }
      if (!best) return;
      used[best.index] = 1;
      line.push(best.to);
    }
  };
  const order = stretches
    .map(([from, to], index) => ({ index, length: far(from, to) }))
    .toSorted((a, b) => b.length - a.length);
  return order.flatMap(({ index }) => {
    const stretch = stretches[index];
    if (used[index] || !stretch) return [];
    used[index] = 1;
    const line = [...stretch];
    goOn(line);
    line.reverse();
    goOn(line);
    return [line];
  });
}
