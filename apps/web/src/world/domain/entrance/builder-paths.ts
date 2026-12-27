import type { BuiltId } from '@bpaz/contracts';

import { builders } from './builders.ts';
import { type Piece, pieces } from './pieces.ts';
import { ease, heightLeft, landingSeconds, moments, smoothstep } from './timeline.ts';

export interface OnScreen {
  readonly x: number;
  readonly y: number;
}

/** Where a point of the map falls on the screen. */
export type Project = (x: number, y: number, z: number) => OnScreen;

export interface Frame extends OnScreen {
  readonly width: number;
  readonly height: number;
  readonly opacity: number;
}

/** One of the five, at one moment. */
export interface BuilderPose extends OnScreen {
  readonly opacity: number;
  /** The label goes before the arrow: only the light arrives at the lantern. */
  readonly labelOpacity: number;
  readonly builds: BuiltId;
  /** The box round what is about to land, as in any editor. */
  readonly frame: Frame | null;
}

/** Each stop of a builder: the pieces, and in the ones with many parts, some of them too. */
interface Stop {
  readonly piece: Piece;
  readonly time: number;
  readonly x: number;
  readonly z: number;
}

const between = 0.11;

const routes: readonly (readonly Stop[])[] = builders.map((_, builder) =>
  pieces
    .filter((piece) => piece.builder === builder)
    .flatMap((piece) => {
      const { gap = 0, lands, parts, at } = piece;
      const skip = gap > 0 ? Math.ceil(between / gap) : parts.length;
      const stops: Stop[] = [{ piece, time: lands, x: at[0], z: at[2] }];
      for (const [index, [x, z]] of parts.entries()) {
        if (index === 0 || parts.length <= 2 || index % skip !== 0) continue;
        stops.push({ piece, time: lands + index * gap, x, z });
      }
      return stops;
    })
    .toSorted((one, other) => one.time - other.time),
);

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** Holding a piece by its top. */
const hold = ({ height }: Piece) => height * 0.8;

function placeOf(
  route: readonly Stop[],
  builder: number,
  clock: number,
  project: Project,
  entry: OnScreen,
): { at: OnScreen; piece: Piece } | null {
  const next = route.findIndex(({ time }) => time > clock);
  const stop = next === -1 ? null : route[next];
  const before = next === -1 ? route.at(-1) : route[next - 1];
  if (!stop) {
    return before
      ? {
          at: project(before.x, before.piece.at[1] + hold(before.piece), before.z),
          piece: before.piece,
        }
      : null;
  }
  const { piece } = stop;
  const top = piece.at[1] + hold(piece);
  const leaves = before?.time ?? moments.start + 0.6;
  const grabs = Math.max(leaves + 0.12, stop.time - landingSeconds * 0.72);
  if (clock >= grabs) {
    const up = piece.fallsFrom * heightLeft(clock, stop.time);
    return { at: project(stop.x, top + up, stop.z), piece };
  }
  // On the way to the next one, in an arc
  const amount = ease((clock - leaves) / (grabs - leaves));
  const to = project(stop.x, top + piece.fallsFrom * heightLeft(grabs, stop.time), stop.z);
  const from = before
    ? project(before.x, before.piece.at[1] + hold(before.piece), before.z)
    : entry;
  const bend = Math.sin(amount * Math.PI) * 0.1 * (builder % 2 === 0 ? 1 : -1);
  return {
    at: {
      x: mix(from.x, to.x, amount) - (to.y - from.y) * bend,
      y: mix(from.y, to.y, amount) + (to.x - from.x) * bend,
    },
    piece,
  };
}

/** The corners of a piece on the map, so that its frame can be drawn on the screen. */
function boxOf({ parts, at, spreads }: Piece) {
  const areas =
    parts.length > 0 ? parts : [[at[0], at[2], spreads * 1.1, spreads * 0.9, 0] as const];
  const box = { west: Infinity, east: -Infinity, north: Infinity, south: -Infinity };
  for (const [x, z, width, depth, turn] of areas) {
    const [cos, sin] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
    const [sideways, along] = [(width * cos + depth * sin) / 2, (width * sin + depth * cos) / 2];
    box.west = Math.min(box.west, x - sideways);
    box.east = Math.max(box.east, x + sideways);
    box.north = Math.min(box.north, z - along);
    box.south = Math.max(box.south, z + along);
  }
  return box;
}
const boxes = new Map(pieces.map((piece) => [piece, boxOf(piece)]));

function frameOf(piece: Piece, clock: number, project: Project): Frame | null {
  // The letters are too many and too small for it
  if (piece.id === 'letters') return null;
  const { lands, gap = 0, parts, at, height } = piece;
  const finishes = lands + Math.max(0, parts.length - 1) * gap;
  const opacity =
    0.85 *
    smoothstep(lands - landingSeconds * 0.95, lands - landingSeconds * 0.55, clock) *
    (1 - smoothstep(Math.max(lands - 0.1, finishes - 0.35), finishes + 0.2, clock));
  const box = boxes.get(piece);
  if (opacity < 0.01 || !box) return null;
  const corners = [box.west, box.east].flatMap((x) =>
    [box.north, box.south].flatMap((z) => [at[1], at[1] + height].map((y) => project(x, y, z))),
  );
  const closing =
    1 - smoothstep(lands - landingSeconds * 0.95, lands - landingSeconds * 0.4, clock);
  const margin = 6 + closing * 10;
  const left = Math.min(...corners.map(({ x }) => x)) - margin;
  const top = Math.min(...corners.map(({ y }) => y)) - margin;
  return {
    x: left,
    y: top,
    width: Math.max(...corners.map(({ x }) => x)) + margin - left,
    height: Math.max(...corners.map(({ y }) => y)) + margin - top,
    opacity,
  };
}

export interface Lantern {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Where the five of them are. Each one goes to the top of its next piece, takes it, comes down
 * with it and goes on. At the end, all of them go to the lantern.
 */
export function posesAt(
  clock: number,
  project: Project,
  lantern: Lantern,
  entries: readonly OnScreen[],
): BuilderPose[] {
  return routes.flatMap((route, builder) => {
    const entry = entries[builder] ?? { x: 0, y: 0 };
    const place = placeOf(route, builder, clock, project, entry);
    if (!place) return [];
    const light = project(lantern.x, lantern.y, lantern.z);
    const gathers = ease(
      (clock - moments.gather + 0.25 - builder * 0.04) / (moments.ignite - moments.gather + 0.1),
    );
    return [
      {
        x: mix(place.at.x, light.x, gathers),
        y: mix(place.at.y, light.y, gathers),
        opacity:
          smoothstep(moments.start + 0.55, moments.start + 0.95, clock) *
          (1 - smoothstep(moments.ignite - 0.25, moments.ignite + 0.05, clock)),
        labelOpacity: 1 - smoothstep(moments.gather, moments.gather + 0.25, clock),
        builds: place.piece.id,
        frame: gathers > 0 ? null : frameOf(place.piece, clock, project),
      },
    ];
  });
}
