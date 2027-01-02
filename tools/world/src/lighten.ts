/**
 * How a town is drawn from afar: thing by thing, with as few faces as each one can have and still be itself. A tile is a
 * card of its colour, a chimney is a box, and a letter goes with all its corners, because without them it is not a letter.
 *
 * All of it was made lighter at once for a time, and the letters of a company were splinters. Everything here is in metres
 * and on the map: a piece travels shrunk, and its node makes it big again.
 */
import { MeshoptSimplifier } from 'meshoptimizer';

import { at, cross, dot, less, unit, type Vector } from './plan/vector.ts';

export interface Faces {
  /** Where each point is, one number after another. */
  readonly points: Float32Array;
  /** Three points for each face. */
  readonly order: Uint32Array;
}

/** Four corners, and towards where they look. */
export interface Side {
  readonly corners: readonly [Vector, Vector, Vector, Vector];
  readonly looks: Vector;
}
/** How something is drawn from afar: with some of its own faces, or with others that are put in its place. */
export type Lighter =
  | { readonly kind: 'own'; readonly order: Uint32Array }
  | { readonly kind: 'other'; readonly sides: readonly Side[] };

export interface Rules {
  /** How far a point may be from where it was, in metres. */
  readonly metres: number;
  /** What is smaller than this, all of it, is not seen. */
  readonly smallest: number;
  /** Nobody sees where a side ends and the next one begins in something whole that is no bigger than this. */
  readonly small?: number;
}

const pointAt = (points: Float32Array, index: number): Vector => [
  at(points, index * 3),
  at(points, index * 3 + 1),
  at(points, index * 3 + 2),
];
const times = (a: Vector, by: number): Vector => [a[0] * by, a[1] * by, a[2] * by];
const sum = (...all: readonly Vector[]): Vector =>
  all.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], [0, 0, 0]);
const lengthOf = (a: Vector): number => Math.hypot(...a);

/** The faces of each thing that touches no other, whatever each face says of the corners that they share. */
export function loosePartsOf({ points, order }: Faces): readonly Uint32Array[] {
  const known = new Map<string, number>();
  const leads = new Uint32Array(points.length / 3);
  const corners = new Uint32Array(points.length / 3);
  for (const index of order) {
    const name = pointAt(points, index)
      .map((value) => Math.round(value * 1000))
      .join();
    const first = known.get(name) ?? index;
    known.set(name, first);
    corners[index] = first;
    leads[first] = first;
  }
  const leaderOf = (one: number): number => {
    let now = one;
    while (at(leads, now) !== now) {
      leads[now] = at(leads, at(leads, now));
      now = at(leads, now);
    }
    return now;
  };
  const cornerAt = (place: number) => at(corners, at(order, place));
  for (let face = 0; face < order.length; face += 3) {
    const leader = leaderOf(cornerAt(face));
    leads[leaderOf(cornerAt(face + 1))] = leader;
    leads[leaderOf(cornerAt(face + 2))] = leader;
  }
  const parts = new Map<number, number[]>();
  for (let face = 0; face < order.length; face += 3) {
    const leader = leaderOf(cornerAt(face));
    const own = parts.get(leader) ?? [];
    own.push(at(order, face), at(order, face + 1), at(order, face + 2));
    parts.set(leader, own);
  }
  return [...parts.values()].map((own) => new Uint32Array(own));
}

/** A face of something, as it is seen. */
interface Seen {
  readonly corners: readonly [Vector, Vector, Vector];
  readonly looks: Vector;
  readonly area: number;
  readonly order: readonly [number, number, number];
}
/** Nobody sees what looks down: the camera never goes under a roof. */
const looksDown = -0.75;
function seenOf(points: Float32Array, part: Uint32Array): Seen[] {
  const seen: Seen[] = [];
  for (let face = 0; face < part.length; face += 3) {
    const [i, j, k] = [at(part, face), at(part, face + 1), at(part, face + 2)];
    const [a, b, c] = [pointAt(points, i), pointAt(points, j), pointAt(points, k)];
    const across = cross(less(b, a), less(c, a));
    const twice = lengthOf(across);
    if (twice < 1e-8) continue;
    const looks = times(across, 1 / twice);
    if (looks[1] > looksDown) {
      seen.push({ corners: [a, b, c], looks, area: twice / 2, order: [i, j, k] });
    }
  }
  return seen;
}

/** The three directions of something, and from where to where it goes along each one. */
interface Frame {
  readonly axes: readonly [Vector, Vector, Vector];
  readonly from: Vector;
  readonly to: Vector;
}
const spread = (corners: readonly Vector[], axis: Vector): [from: number, to: number] => {
  let [from, to] = [Infinity, -Infinity];
  for (const corner of corners) {
    const here = dot(corner, axis);
    from = Math.min(from, here);
    to = Math.max(to, here);
  }
  return [from, to];
};

const upwards: Vector = [0, 1, 0];
/** With so many edges looked at, one of them goes along the smallest rectangle. */
const edgesEnough = 48;
/** The smallest box round some corners with a side that looks to `looks`. Its other sides go along an edge. */
function frameOf(seen: readonly Seen[], corners: readonly Vector[], looks: Vector): Frame | null {
  const edges = seen
    .slice(0, edgesEnough)
    .flatMap(({ corners: [a, b, c] }) => [less(b, a), less(c, b), less(a, c)]);
  let best: Frame | null = null;
  let smallest = Infinity;
  for (const edge of edges) {
    const flat = less(edge, times(looks, dot(edge, looks)));
    if (lengthOf(flat) < 1e-4) continue;
    const along = unit(flat);
    const aside = cross(looks, along);
    const [[a, b], [c, d]] = [spread(corners, along), spread(corners, aside)];
    const area = (b - a) * (d - c);
    if (area >= smallest) continue;
    smallest = area;
    const [e, f] = spread(corners, looks);
    best = { axes: [along, aside, looks], from: [a, c, e], to: [b, d, f] };
  }
  return best;
}

/** The point of a frame that is so far along each one of its axes. */
const pointOf = ({ axes: [one, other, third] }: Frame, [a, b, c]: Vector): Vector =>
  sum(times(one, a), times(other, b), times(third, c));

/** Of what a card or a box covers there may be this much with nothing behind, in square metres: a hole is a window. */
const mostHole = 0.02;
/** And this part of it: what fills less is not a rectangle, and its shape is what it says. */
const leastFull = 0.7;
const isFull = (covered: number, area: number) =>
  covered >= area * leastFull && area - covered <= mostHole;

/** Towards where most of something looks. Of something thin that is closed, towards one of its two big sides. */
function frontOf(seen: readonly Seen[]): Vector {
  let front: Vector = upwards;
  let most = 0;
  for (const { looks } of seen.slice(0, edgesEnough)) {
    const area = seen.reduce(
      (all, one) => all + (dot(one.looks, looks) > 0.8 ? one.area * dot(one.looks, looks) : 0),
      0,
    );
    if (area <= most * 1.001) continue;
    most = area;
    front = looks;
  }
  const near = seen.filter((one) => dot(one.looks, front) > 0.8);
  return unit(sum(...near.map(({ looks, area }) => times(looks, area))));
}

/** The rectangle of a frame that goes across it, at some height over the plane that it lies on. */
const across = (frame: Frame, depth: number): Side => {
  const [[a, b], [c, d]] = [frame.from, frame.to];
  const corner = (one: number, other: number) => pointOf(frame, [one, other, depth]);
  return {
    corners: [corner(a, b), corner(c, b), corner(c, d), corner(a, d)],
    looks: frame.axes[2],
  };
};

/** Something flat with four corners, more or less: a tile, a window, a panel. */
function cardOf(seen: readonly Seen[], frame: Frame, metres: number): Side[] | null {
  const { from, to, axes } = frame;
  const [, , looks] = axes;
  if (to[2] - from[2] > metres * 2) return null;
  let [covered, depth] = [0, 0];
  for (const one of seen) {
    const area = one.area * Math.max(0, dot(one.looks, looks));
    covered += area;
    depth += (area * dot(sum(...one.corners), looks)) / 3;
  }
  if (!isFull(covered, (to[0] - from[0]) * (to[1] - from[1]))) return null;
  // As far out as most of it is
  return [across(frame, depth / covered)];
}

/** Something long that is not wider than this, in metres, is a bar: from afar, two cards that cross. */
const barAtMost = 0.13;
function barOf(frame: Frame): Side[] | null {
  const { axes, from, to } = frame;
  const sizes = to.map((end, index) => end - at(from, index));
  const [longest = 0, second = 0] = sizes.toSorted((one, other) => other - one);
  if (second > barAtMost || longest < second * 3) return null;
  const middle = (index: number) => (at(from, index) + at(to, index)) / 2;
  const [along, aside, looks] = axes;
  // The other card goes along it too, and looks to a side
  const isAlong = at(sizes, 0) > at(sizes, 1);
  const turned: Frame = isAlong
    ? { axes: [along, looks, aside], from: [from[0], from[2], from[1]], to: [to[0], to[2], to[1]] }
    : { axes: [aside, looks, along], from: [from[1], from[2], from[0]], to: [to[1], to[2], to[0]] };
  return [across(frame, middle(2)), across(turned, middle(isAlong ? 1 : 0))];
}

/** Something upright with four walls and a roof, more or less: a chimney, a machine, a post. Nobody sees its floor. */
function boxOf(seen: readonly Seen[], corners: readonly Vector[], metres: number): Side[] | null {
  const frame = frameOf(seen, corners, upwards);
  if (!frame) return null;
  const { axes, from, to } = frame;
  /** Far from all of its sides: there is something there that a box does not have. */
  const isInside = (corner: Vector) =>
    axes.every((axis, index) => {
      const here = dot(corner, axis);
      return here - at(from, index) > metres && at(to, index) - here > metres;
    });
  if (corners.some(isInside)) return null;
  const [a, b, c] = from;
  const [d, e, f] = to;
  const at3 = (one: number, other: number, up: number) => pointOf(frame, [one, other, up]);
  const [along, aside] = axes;
  const sides: Side[] = [
    { looks: upwards, corners: [at3(a, b, f), at3(d, b, f), at3(d, e, f), at3(a, e, f)] },
    { looks: along, corners: [at3(d, b, c), at3(d, e, c), at3(d, e, f), at3(d, b, f)] },
    { looks: times(along, -1), corners: [at3(a, b, c), at3(a, e, c), at3(a, e, f), at3(a, b, f)] },
    { looks: aside, corners: [at3(a, e, c), at3(d, e, c), at3(d, e, f), at3(a, e, f)] },
    { looks: times(aside, -1), corners: [at3(a, b, c), at3(d, b, c), at3(d, b, f), at3(a, b, f)] },
  ];
  const areaOf = ({ corners: [one, two, , four] }: Side) =>
    lengthOf(less(two, one)) * lengthOf(less(four, one));
  const isFair = sides.every((side) => {
    const area = areaOf(side);
    const covered = seen.reduce(
      (all, one) =>
        all + (dot(one.looks, side.looks) > 0.7 ? one.area * dot(one.looks, side.looks) : 0),
      0,
    );
    return area < mostHole / 2 || isFull(Math.min(area, covered), area);
  });
  if (!isFair) return null;
  return sides.filter((side) => areaOf(side) > mostHole / 20);
}

/** A pot of flowers, a wheel. In metres, and unless the piece says something else. */
const usuallySmall = 0.8;
/** A point may be so far out of its place for each metre that something is wide. */
const partOfItself = 0.12;

/**
 * How one of the things of a piece is drawn from afar, as cheap as it can be. Null when it is too small to be seen.
 */
export function lighterOf(
  points: Float32Array,
  part: Uint32Array,
  { metres, smallest, small = usuallySmall }: Rules,
  isOneColour = true,
): Lighter | null {
  const seen = seenOf(points, part);
  const corners = [...new Set(seen.flatMap(({ order }) => order))].map((index) =>
    pointAt(points, index),
  );
  const sizes = ([[1, 0, 0], upwards, [0, 0, 1]] as const)
    .map((axis) => spread(corners, axis))
    .map(([from, to]) => to - from)
    .toSorted((one, other) => other - one);
  const [longest = 0, second = 0] = sizes;
  if (seen.length === 0 || longest < smallest) return null;
  const order = new Uint32Array(seen.flatMap((one) => one.order));
  const [own] = MeshoptSimplifier.simplify(
    order,
    points,
    3,
    0,
    Math.min(metres, second * partOfItself),
    // The corners of a wall are its own. The ones of something small are not missed
    longest < small ? ['ErrorAbsolute', 'Permissive'] : ['ErrorAbsolute'],
  );
  const kept: Lighter = { kind: 'own', order: own.length > 0 ? own : order };
  // A thing of several colours is told by them, and what is put in its place has only one
  if (!isOneColour || own.length <= 6) return kept;
  const frame = frameOf(seen, corners, frontOf(seen));
  const others = [
    frame && cardOf(seen, frame, metres),
    frame && barOf(frame),
    // A round post is a square one, a bit farther out
    boxOf(seen, corners, metres * 1.4),
  ]
    .filter((sides) => sides !== null)
    .toSorted((one, other) => one.length - other.length);
  const [sides] = others;
  return sides && sides.length * 6 < own.length ? { kind: 'other', sides } : kept;
}
