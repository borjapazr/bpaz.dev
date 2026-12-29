/**
 * Draws the plan that is behind every page of the website: the map itself, seen by the camera of its photograph, so what
 * the light shows is exactly what was drawn. It starts from the pieces that the website downloads, and nothing else.
 *
 * It is a sketch and not a tracing: a wall is drawn and its bricks are not. What is there is in `plan/scene.ts`, who has a
 * line in `plan/between.ts` and `plan/works.ts`, and what is left out in `plan/crowd.ts`.
 *
 * Usage: `mise run world:plan`. It writes the three sheets in `apps/web/public/blueprint`, always the same.
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { deflateRawSync } from 'node:zlib';

import { lantern, openSea, sheets } from '../../../apps/web/src/blueprint/domain/sheet.ts';
import { linesOf, type OutlineKind } from './plan/between.ts';
import { createCrowd } from './plan/crowd.ts';
import { drawDepths } from './plan/depths.ts';
import { inside, round, simplify } from './plan/hand.ts';
import { root } from './plan/lens.ts';
import { traceOutlines } from './plan/outlines.ts';
import { readScene } from './plan/scene.ts';
import { aroundSigns } from './plan/signs.ts';
import { encode, type Stroke } from './plan/strokes-file.ts';
import { far, long, type OnSheet } from './plan/vector.ts';
import { drawRelief, drawWorks, type WorkKind } from './plan/works.ts';

type LineKind = OutlineKind | WorkKind | 'relief' | 'depth';

interface Look {
  readonly darkness: number;
  /** Who is drawn first has the paper for itself. */
  readonly turn: number;
  /** How much ink there may already be where it goes. */
  readonly most: number;
  /** Shorter than this it is not worth a stroke. In units of the sheet. */
  readonly least: number;
  /** How far from the real line a stroke may go, to need fewer points. */
  readonly loose: number;
}

const look = (
  darkness: number,
  turn: number,
  { most, least, loose = 0.3 }: Partial<Look> & Pick<Look, 'most' | 'least'>,
): Look => ({ darkness, turn, most, least, loose });

/** As in any plan, what matters has more ink: where the land ends, and the shape of what stands on it. */
const looks: Readonly<Record<LineKind, Look>> = {
  coast: look(3, 0, { most: 99, least: 3 }),
  horizon: look(2, 0, { most: 99, least: 6 }),
  // Whoever is a sign is always drawn, whole: see `plan/signs.ts`
  sign: look(4, 0, { most: 99, least: 0, loose: 0.1 }),
  ridge: look(2, 1, { most: 40, least: 5 }),
  road: look(2, 1, { most: 40, least: 4 }),
  shore: look(2, 2, { most: 30, least: 5 }),
  end: look(3, 2, { most: 22, least: 2, loose: 0.2 }),
  wall: look(3, 2, { most: 20, least: 3 }),
  corner: look(2, 3, { most: 13, least: 5, loose: 0.2 }),
  rock: look(2, 3, { most: 14, least: 6 }),
  leaf: look(2, 4, { most: 14, least: 5, loose: 0.35 }),
  colour: look(1, 5, { most: 8, least: 5, loose: 0.2 }),
  crack: look(2, 6, { most: 7, least: 7, loose: 0.4 }),
  'rock-inside': look(2, 6, { most: 12, least: 4 }),
  'leaf-inside': look(1, 7, { most: 6, least: 6, loose: 0.35 }),
  relief: look(1, 8, { most: 14, least: 14, loose: 0.4 }),
  depth: look(1, 9, { most: 40, least: 9, loose: 0.35 }),
};

const scene = await readScene();
const { canvas } = scene;
const shores = scene.things.filter(({ piece }) => piece === 'ground' || piece === 'beyond');

const lines: readonly {
  readonly kind: LineKind;
  readonly points: readonly OnSheet[];
  readonly isBoat?: boolean;
}[] = [
  ...traceOutlines(canvas, linesOf(scene)),
  ...drawWorks(scene).map(({ kind, points, thing }) => ({
    kind,
    points,
    isBoat: scene.isBoat(thing),
  })),
  ...drawRelief(scene).map((points) => ({ kind: 'relief' as const, points })),
  ...drawDepths(shores, canvas).map((points) => ({
    kind: 'depth' as const,
    points: round(points, 4),
  })),
];

/** A long line is a wall and a short one is a tile. And what is far away has less weight. */
function weigh(points: readonly OnSheet[], darkness: number): number {
  const [x, y] = points[Math.floor(points.length / 2)] ?? [0, 0];
  const isLong = darkness > 1 && long(points) > 16;
  const isFar = canvas.nearAt(x, y) < 1 / 175;
  return Math.max(1, darkness + Number(isLong) - Number(isFar));
}

const fit = createCrowd();
const strokes = lines
  .flatMap(({ kind, points, isBoat = false }) => {
    const own = looks[kind];
    const isSign = kind === 'sign';
    return (isSign ? [points] : aroundSigns(points)).map((part) => ({
      look: own,
      isBoat,
      isSign,
      points: simplify(part, own.loose),
    }));
  })
  .toSorted((a, b) => a.look.turn - b.look.turn || long(b.points) - long(a.points))
  .flatMap(({ points, isBoat, isSign, look: { most, least, darkness } }) =>
    (isSign ? [points] : fit(points, most, least)).map((part) => ({
      points: part,
      darkness: isSign ? darkness : weigh(part, darkness),
      isBoat,
    })),
  );

/**
 * The boats of the open sea go with it, although some of them float over the first sheet: a small screen does not see
 * them. And the hand draws each sheet from the side where people come from.
 */
const files = {
  home: { ...sheets.home, start: [lantern.x, lantern.y] },
  east: { from: sheets.home.to, to: sheets.east.to, start: [sheets.home.to, 500] },
  sea: { from: openSea.from, to: 0, start: [0, 500] },
} as const satisfies Record<string, { from: number; to: number; start: OnSheet }>;

for (const [name, { from, to, start }] of Object.entries(files)) {
  const own = strokes.flatMap(({ points, darkness, isBoat }): Stroke[] => {
    if (isBoat) return name === 'sea' ? [{ points, darkness }] : [];
    return inside(points, from, to).map((part) => ({ points: part, darkness }));
  });
  const away = ({ points }: Stroke) =>
    Math.min(...[points[0], points.at(-1)].map((end) => (end ? far(end, start) : Infinity)));
  const ordered = own.toSorted((a, b) => away(a) - away(b));
  const packed = deflateRawSync(encode(ordered), { level: 9 });
  await writeFile(path.join(root, 'apps/web/public/blueprint', `${name}.strokes`), packed);
  console.warn(`${name}: ${ordered.length} strokes, ${Math.round(packed.length / 1024)} KB`);
}
