/**
 * Draws the village of Frades on the sheet of the home page: `node tools/pictures/redraw-village.ts`.
 *
 * The light of the lighthouse shows the map under the lines, so both have to say the same. This takes
 * away what was drawn there and draws what there is now: the edges that a draughtsman would mark, from
 * the camera of the sheet and only where nothing of the village is in front. It can be run again.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { deflateRawSync, inflateRawSync } from 'node:zlib';

import { decodeStrokes } from '../../apps/web/src/blueprint/domain/strokes.ts';
import camera from '../../art/world/home-camera.json' with { type: 'json' };

type Three = readonly [x: number, y: number, z: number];
type Spot = readonly [x: number, y: number];
interface Stroke {
  readonly points: readonly Spot[];
  readonly darkness: number;
}

const file = new URL('../../apps/web/public/blueprint/home.strokes', import.meta.url);
const height = 1000;
const width = height * camera.aspect;
/** The darkness that everything around has. */
const ink = 2;

/** Where the village is on the sheet, and nothing else but trees and roads. */
const area: readonly Spot[] = [
  [1583, 249],
  [1602, 231],
  [1664, 236],
  [1700, 219],
  [1756, 205],
  [1800, 204],
  [1815, 212],
  [1813, 228],
  [1817, 238],
  [1831, 240],
  [1831, 262],
  [1740, 276],
  [1664, 292],
  [1590, 292],
  [1590, 256],
];

const at = (list: readonly number[], index: number) => list[index] ?? 0;
const minus = (a: Three, b: Three): Three => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Three, b: Three) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Three, b: Three): Three => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const between = (a: Three, b: Three, part: number): Three => [
  a[0] + (b[0] - a[0]) * part,
  a[1] + (b[1] - a[1]) * part,
  a[2] + (b[2] - a[2]) * part,
];

const { matrix, projection } = camera;
const eye: Three = [at(matrix, 12), at(matrix, 13), at(matrix, 14)];
const axis = (index: number): Three => [
  at(matrix, index * 4),
  at(matrix, index * 4 + 1),
  at(matrix, index * 4 + 2),
];

function onSheet(place: Three): Spot {
  const from = minus(place, eye);
  const [right, up, back] = [dot(from, axis(0)), dot(from, axis(1)), dot(from, axis(2))];
  const across = (at(projection, 0) * right + at(projection, 8) * back) / -back;
  const above = (at(projection, 5) * up + at(projection, 9) * back) / -back;
  return [(across / 2 + 0.5) * width, (0.5 - above / 2) * height];
}

const lines: (readonly [Three, Three])[] = [];
const walls: (readonly [Three, Three, Three])[] = [];

/** From the metres of a house, with its front to the south, to the ones of the map. */
const standing =
  ([east, level, south]: Three, turn = 0) =>
  ([x, y, z]: Three): Three => [
    east + x * Math.cos(turn) + z * Math.sin(turn),
    level + y,
    south - x * Math.sin(turn) + z * Math.cos(turn),
  ];

function draw(corners: readonly Three[], isClosed = true): void {
  for (const [index, corner] of corners.entries()) {
    const next = corners[index + 1] ?? (isClosed ? corners[0] : undefined);
    if (next) lines.push([corner, next]);
  }
}

function hide([first, ...others]: readonly Three[]): void {
  for (const [index, corner] of others.entries()) {
    const next = others[index + 1];
    if (first && next) walls.push([first, corner, next]);
  }
}

function box(put: ReturnType<typeof standing>, from: Three, to: Three, isDrawn = true): void {
  const [x1, y1, z1] = from;
  const [x2, y2, z2] = to;
  const faces: readonly (readonly Three[])[] = [
    [
      [x1, y1, z2],
      [x2, y1, z2],
      [x2, y2, z2],
      [x1, y2, z2],
    ],
    [
      [x1, y1, z1],
      [x2, y1, z1],
      [x2, y2, z1],
      [x1, y2, z1],
    ],
    [
      [x1, y1, z1],
      [x1, y1, z2],
      [x1, y2, z2],
      [x1, y2, z1],
    ],
    [
      [x2, y1, z1],
      [x2, y1, z2],
      [x2, y2, z2],
      [x2, y2, z1],
    ],
    [
      [x1, y2, z1],
      [x2, y2, z1],
      [x2, y2, z2],
      [x1, y2, z2],
    ],
  ];
  for (const face of faces) {
    const corners = face.map(put);
    hide(corners);
    if (isDrawn) draw(corners);
  }
}

interface House {
  readonly wide: number;
  readonly deep: number;
  readonly eaves: number;
  readonly rise: number;
  /** Whether its ridge goes from side to side, or from front to back. */
  readonly ridge: 'across' | 'along';
  readonly out: number;
}

function house(
  put: ReturnType<typeof standing>,
  { wide, deep, eaves, rise, ridge, out }: House,
): void {
  const [x, z] = [wide / 2, deep / 2];
  box(put, [-x, 0, -z], [x, eaves, z]);
  const isAcross = ridge === 'across';
  const [far, side] = isAcross ? [x, z] : [z, x];
  const slope = rise / side;
  const place = (along: number, level: number, aside: number): Three =>
    put(isAcross ? [along, level, aside] : [aside, level, along]);
  const low = eaves - out * slope;
  const edge = far + out;
  for (const way of [-1, 1]) {
    // Each side of the roof, and the triangle of the wall under it
    const roof = [
      place(-edge, eaves + rise + 0.05, 0),
      place(edge, eaves + rise + 0.05, 0),
      place(edge, low + 0.05, way * (side + out)),
      place(-edge, low + 0.05, way * (side + out)),
    ];
    hide(roof);
    draw(roof);
    const gable = [
      place(way * far, eaves, -side),
      place(way * far, eaves, side),
      place(way * far, eaves + rise, 0),
    ];
    hide(gable);
  }
}

/** A hole or a sign on a wall that looks to the south. */
const onFront = (
  put: ReturnType<typeof standing>,
  z: number,
  [x, y]: Spot,
  [wide, tall]: Spot,
): void => {
  const [left, right] = [x - wide / 2, x + wide / 2];
  draw(
    [
      [left, y - tall / 2, z + 0.03],
      [right, y - tall / 2, z + 0.03],
      [right, y + tall / 2, z + 0.03],
      [left, y + tall / 2, z + 0.03],
    ].map((corner) => put([at(corner, 0), at(corner, 1), at(corner, 2)])),
  );
};
/** And on the one that looks to the west, which is the other one that is seen. */
const onSide = (
  put: ReturnType<typeof standing>,
  x: number,
  [z, y]: Spot,
  [wide, tall]: Spot,
): void => {
  const [back, front] = [z - wide / 2, z + wide / 2];
  draw([
    put([x - 0.03, y - tall / 2, back]),
    put([x - 0.03, y - tall / 2, front]),
    put([x - 0.03, y + tall / 2, front]),
    put([x - 0.03, y + tall / 2, back]),
  ]);
};

/** The same measures as `art/lib/frades`. Of each building, only what is seen from the sheet. */
function drawVillage(): void {
  const level = 4.62;
  const home = standing([44.75, level, -13.3]);
  house(home, { wide: 4, deep: 2.7, eaves: 2.5, rise: 0.98, ridge: 'across', out: 0.17 });
  box(home, [1.27, 2.5, 1.05], [1.89, 4.05, 1.41]);
  draw([home([-2, 1.26, -1.35]), home([-2, 1.26, 1.35]), home([2, 1.26, 1.35])], false);
  for (const x of [-1.22, 0, 1.22]) onFront(home, 1.35, [x, 1.9], [0.42, 0.56]);
  for (const x of [-1.14, 1.1]) onFront(home, 1.35, [x, 0.72], [0.44, 0.6]);
  onFront(home, 1.35, [0, 0.55], [0.62, 1.1]);
  onSide(home, -2, [0.3, 1.88], [0.36, 0.5]);
  onSide(home, -2, [-0.25, 0.72], [0.36, 0.54]);
  // The railing of its garden
  for (const up of [0.16, 0.42]) {
    draw(
      [
        home([-2.05, up, 0.15]),
        home([-4.35, up, 0.15]),
        home([-4.35, up, 3]),
        home([1.95, up, 3]),
        home([1.95, up, 1.62]),
      ],
      false,
    );
  }

  const stable = standing([49.4, level, -14.1]);
  house(stable, { wide: 4.9, deep: 5, eaves: 1.45, rise: 0.64, ridge: 'along', out: 0.2 });
  onFront(stable, 2.5, [-0.78, 0.62], [1.5, 1.24]);
  box(stable, [0.42, 0, 2.5], [2.02, 1.12, 3.54]);
  onFront(stable, 3.54, [1.32, 0.42], [0.76, 0.46]);

  const shed = standing([54.3, level, -14.3]);
  house(shed, { wide: 4.3, deep: 4.2, eaves: 1.62, rise: 0.62, ridge: 'along', out: 0.24 });
  for (const x of [-1, 1.1]) onFront(shed, 2.1, [x, 0.78], [2, 1.56]);

  const salon = standing([59.2, level, -13], -0.04);
  house(salon, { wide: 4.6, deep: 3.1, eaves: 1.78, rise: 0.72, ridge: 'across', out: 0.13 });
  onFront(salon, 1.55, [-0.42, 1.55], [2.3, 0.34]);
  onFront(salon, 1.55, [-1.08, 0.83], [1.95, 0.82]);
  onFront(salon, 1.55, [0.7, 0.62], [0.62, 1.24]);
  onFront(salon, 1.55, [1.68, 0.87], [0.56, 0.62]);
  draw(
    [
      salon([-2.4, 0.02, 1.55]),
      salon([-2.4, 0.02, 3.2]),
      salon([2.4, 0.02, 3.2]),
      salon([2.4, 0.02, 1.55]),
    ],
    false,
  );
  // The cement in front of the stable and the shed
  draw(
    [
      [47.1, level, -11.55],
      [47.1, level, -9.8],
      [56.65, level, -9.8],
      [56.65, level, -11.55],
    ],
    false,
  );

  // Half a court, its lines and its hoop
  const court = standing([37.65, level, -15.5]);
  draw([court([-2.35, 0, 0]), court([2.35, 0, 0]), court([2.35, 0, 4.2]), court([-2.35, 0, 4.2])]);
  draw([
    court([-0.62, 0, 0.42]),
    court([-0.62, 0, 2.15]),
    court([0.62, 0, 2.15]),
    court([0.62, 0, 0.42]),
  ]);
  draw(
    Array.from({ length: 13 }, (_, step) => {
      const angle = (step / 12) * Math.PI;
      return court([Math.cos(angle) * 2.25, 0, 1.1 + Math.sin(angle) * 2.25]);
    }),
    false,
  );
  for (const side of [-0.045, 0.045]) {
    draw([court([side, 0, 0.02]), court([side, 2.05, 0.02])], false);
  }
  onFront(court, 0.42, [0, 2.32], [1.12, 0.75]);
  onFront(court, 0.42, [0, 2.29], [0.44, 0.3]);
  draw(
    Array.from({ length: 10 }, (_, step) => {
      const angle = (step / 10) * Math.PI * 2;
      return court([Math.cos(angle) * 0.2, 2.05, 0.69 + Math.sin(angle) * 0.2]);
    }),
  );
}

/** Whether something of the village is in front of a point, seen from the sheet. */
function isHidden(place: Three, slack = 0.12): boolean {
  const way = minus(place, eye);
  const far = Math.hypot(...way);
  return walls.some(([a, b, c]) => {
    const [one, other] = [minus(b, a), minus(c, a)];
    const side = cross(way, other);
    const size = dot(one, side);
    if (Math.abs(size) < 1e-9) return false;
    const from = minus(eye, a);
    const u = dot(from, side) / size;
    if (u < 0 || u > 1) return false;
    const up = cross(from, one);
    const v = dot(way, up) / size;
    if (v < 0 || u + v > 1) return false;
    const reached = dot(other, up) / size;
    return reached > 0 && reached * far < far - slack;
  });
}

const apart = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const shortest = 2.2;

/** The parts of a line for which a rule is true, as points that it passes through. */
function partsWhere<P>(
  line: readonly [P, P],
  steps: number,
  mix: (a: P, b: P, part: number) => P,
  isKept: (place: P) => boolean,
): (readonly [P, P])[] {
  const parts: (readonly [P, P])[] = [];
  let start: P | null = null;
  let last = line[0];
  for (let step = 0; step <= steps; step++) {
    const place = mix(...line, step / steps);
    if (isKept(place)) {
      start ??= place;
      last = place;
    } else if (start !== null) {
      parts.push([start, last]);
      start = null;
    }
  }
  if (start !== null) parts.push([start, last]);
  return parts;
}

function seenLines(): Stroke[] {
  const drawn = new Set<string>();
  return lines.flatMap((line) => {
    const long = apart(onSheet(line[0]), onSheet(line[1]));
    return partsWhere(
      line,
      Math.max(3, Math.ceil(long)),
      between,
      (place) => !isHidden(place),
    ).flatMap((part) => {
      const points = part.map(onSheet);
      const [from, to] = points;
      if (!from || !to || apart(from, to) < shortest) return [];
      // Two walls that touch have the same edge
      const name = points
        .map((spot) => spot.map((value) => Math.round(value / 1.2)).join(','))
        .toSorted()
        .join(' ');
      if (drawn.has(name)) return [];
      drawn.add(name);
      return [{ points, darkness: ink }];
    });
  });
}

function isInside([x, y]: Spot, corners: readonly Spot[]): boolean {
  let inside = false;
  for (const [index, [ax, ay]] of corners.entries()) {
    const [bx, by] = corners.at(index - 1) ?? [0, 0];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

const mixSpots = (a: Spot, b: Spot, part: number): Spot => [
  a[0] + (b[0] - a[0]) * part,
  a[1] + (b[1] - a[1]) * part,
];

/** The crown of a tree is a few round hoops, one over another, and its trunk hangs from them. */
const isCrown = ({ points }: Stroke): boolean => {
  const [first, last] = [points[0], points.at(-1)];
  if (!first || !last || points.length < 7 || apart(first, last) > 2) return false;
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const wide = Math.max(...xs) - Math.min(...xs);
  const tilt = (ys[xs.indexOf(Math.max(...xs))] ?? 0) - (ys[xs.indexOf(Math.min(...xs))] ?? 0);
  // Level, as nothing of a house is from here
  return wide < 40 && Math.abs(tilt) < 3 && wide > (Math.max(...ys) - Math.min(...ys)) * 2;
};
const crownsOf = (strokes: readonly Stroke[]) =>
  strokes.filter(isCrown).map(({ points }) => {
    const sum = points.reduce(([x, y], [a, b]) => [x + a, y + b] as const, [0, 0] as const);
    return [sum[0] / points.length, sum[1] / points.length] as const;
  });
const isTrunk = ({ points }: Stroke, crowns: readonly Spot[]): boolean => {
  const [top, foot] = points.toSorted(([, a], [, b]) => a - b);
  if (points.length !== 2 || !top || !foot || foot[1] - top[1] < 7) return false;
  if (Math.abs(foot[0] - top[0]) > (foot[1] - top[1]) * 0.25) return false;
  return crowns.some(([x, y]) => Math.abs(x - top[0]) < 2.5 && Math.abs(y - top[1]) < 5);
};

/** How much of a stroke is in the village, asked once for each unit of its length. */
const shareInside = ({ points }: Stroke): number => {
  const spots = points.slice(1).flatMap((point, index) => {
    const from = points[index] ?? point;
    const steps = Math.max(1, Math.ceil(apart(from, point)));
    return Array.from({ length: steps }, (_, step) => mixSpots(from, point, (step + 0.5) / steps));
  });
  return spots.filter((spot) => isInside(spot, area)).length / Math.max(1, spots.length);
};

/** What is over the walls of the village and behind it is not seen any more. */
function outline(): (spot: Spot) => boolean {
  const flat = walls.map((wall) => wall.map(onSheet));
  return (spot) => flat.some((corners) => isInside(spot, corners));
}

/** Trees that are in front of the houses have their feet lower than this on the sheet. */
const inFront = 264;

function clear(strokes: readonly Stroke[]): Stroke[] {
  const crowns = crownsOf(strokes);
  const isCovered = outline();
  return strokes.flatMap((stroke) => {
    const isTree = isCrown(stroke) || isTrunk(stroke, crowns);
    if (!isTree) return shareInside(stroke) > 0.6 ? [] : [stroke];
    const lowest = Math.max(...stroke.points.map(([, y]) => y));
    if (lowest > inFront || !stroke.points.some(isCovered)) return [stroke];
    return stroke.points
      .slice(1)
      .flatMap((point, index) =>
        partsWhere<Spot>(
          [stroke.points[index] ?? point, point],
          6,
          mixSpots,
          (spot) => !isCovered(spot),
        ),
      )
      .filter(([from, to]) => apart(from, to) > 1)
      .map((points) => ({ points, darkness: stroke.darkness }));
  });
}

function readStrokes(bytes: Uint8Array): Stroke[] {
  const { count, start, size, darkness, points } = decodeStrokes(bytes);
  return Array.from({ length: count }, (_, index) => ({
    darkness: darkness[index] ?? 0,
    points: Array.from({ length: size[index] ?? 0 }, (__, point): Spot => {
      const first = ((start[index] ?? 0) + point) * 2;
      return [points[first] ?? 0, points[first + 1] ?? 0];
    }),
  }));
}

/** As `decodeStrokes` reads them: steps from point to point, in halves. */
function writeStrokes(strokes: readonly Stroke[]): Uint8Array {
  const bytes: number[] = [];
  const put = (value: number): void => {
    let left = value < 0 ? -value * 2 - 1 : value * 2;
    while (left > 127) {
      bytes.push((left & 127) | 128);
      left >>= 7;
    }
    bytes.push(left);
  };
  let [x, y] = [0, 0];
  for (const { points, darkness } of strokes) {
    put(points.length);
    put(darkness);
    for (const [across, down] of points) {
      const [nextX, nextY] = [Math.round(across * 2), Math.round(down * 2)];
      put(nextX - x);
      put(nextY - y);
      [x, y] = [nextX, nextY];
    }
  }
  return Uint8Array.from(bytes);
}

drawVillage();
const before = readStrokes(inflateRawSync(await readFile(file)));
const drawn = seenLines();
const first = before.findIndex((stroke) => shareInside(stroke) > 0.6);
const kept = clear(before);
// In the turn of what was there: the sheet is drawn in order
const turn = Math.max(0, clear(before.slice(0, first)).length);
const after = [...kept.slice(0, turn), ...drawn, ...kept.slice(turn)];
await writeFile(file, deflateRawSync(writeStrokes(after), { level: 9 }));
console.log(`${before.length} strokes, and now ${after.length}: ${drawn.length} of the village`);
