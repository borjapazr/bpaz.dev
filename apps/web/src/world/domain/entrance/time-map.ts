import { type Footprint, type Piece, pieces } from './pieces.ts';
import { landingSeconds, lightArrives } from './timeline.ts';

/** The part of the map with times of its own, in metres. */
export const mapped = { west: -92, north: -128, width: 224, depth: 244 } as const;
/** A cell is two metres: the shader draws what is in between. */
const cell = 2;

/** Later than anything: what no builder reaches waits for the light of the lighthouse. */
const never = 60;
const lighthouse = { x: -54.6, z: 8.9 } as const;

const soften = (t: number) => t * t * (3 - 2 * t);

function corner(i: number, j: number): number {
  const value = Math.sin(i * 127.1 + j * 311.7) * 43_758.5453;
  return value - Math.floor(value);
}

/** Smooth noise that is always the same, from 0 to 1. It is what makes a stain of paint. */
function noise(x: number, z: number): number {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [soften(x - i), soften(z - j)];
  const top = corner(i, j) * (1 - u) + corner(i + 1, j) * u;
  const bottom = corner(i, j + 1) * (1 - u) + corner(i + 1, j + 1) * u;
  return top * (1 - v) + bottom * v;
}
const stain = (x: number, z: number) =>
  noise(x, z) * 0.55 + noise(x * 2.1 + 9, z * 2.1) * 0.3 + noise(x * 4.3, z * 4.3 + 5) * 0.15;

/** How uneven a stain is: from half as far to half as far again. */
const uneven = (wet: number) => 1 + (wet - 0.48) * 1.15;

/** When the colour of a piece has walked this far. It starts just before the piece lands. */
function inkAfter({ lands, spreads }: Piece, metres: number): number {
  const start = lands - 0.85;
  const seconds = 0.8 + spreads * 0.034;
  const walked = metres / spreads;
  return walked < 1
    ? start + seconds * (1 - Math.sqrt(1 - walked))
    : start + seconds + (metres - spreads) / 34;
}

export interface TimeMap {
  readonly width: number;
  readonly depth: number;
  /** For each cell, when the colour arrives and which builder brings it. */
  readonly cells: Float32Array;
}

/** One row of cells after another, for who cannot stop until all of them are done. The map is right when it ends. */
export function* drawTimeMap(): Generator<void, TimeMap> {
  const { west, north } = mapped;
  const [width, depth] = [mapped.width / cell, mapped.depth / cell];
  const cells = new Float32Array(width * depth * 2);
  for (let j = 0; j < depth; j++) {
    for (let i = 0; i < width; i++) {
      const x = west + (i + 0.5) * cell;
      const z = north + (j + 0.5) * cell;
      let first = never;
      let builder = 0;
      // Fourteen thousand cells by each piece: here everything that is not a sum is noticed
      for (let index = 0; index < pieces.length; index++) {
        const piece = pieces[index];
        if (!piece) continue;
        const [east, south] = [x - piece.at[0], z - piece.at[2]];
        const square = east * east + south * south;
        // None begins before it lands, and the noise is what costs: most are too late to win even with the best of it
        if (square > 95 * 95 || piece.lands - 0.85 >= first) continue;
        const distance = Math.sqrt(square);
        if (inkAfter(piece, distance * uneven(0)) >= first) continue;
        const time = inkAfter(piece, distance * uneven(stain(x * 0.115 + index * 7.3, z * 0.115)));
        if (time < first) {
          first = time;
          ({ builder } = piece);
        }
      }
      cells[(j * width + i) * 2] = first;
      cells[(j * width + i) * 2 + 1] = builder;
    }
    yield;
  }
  return { width, depth, cells };
}

/** All of it at once. */
export function createTimeMap(): TimeMap {
  const rows = drawTimeMap();
  for (;;) {
    const row = rows.next();
    if (row.done) return row.value;
  }
}

function inkAt({ cells, width, depth }: TimeMap, x: number, z: number): number {
  const i = Math.floor((x - mapped.west) / cell);
  const j = Math.floor((z - mapped.north) / cell);
  return i < 0 || j < 0 || i >= width || j >= depth ? never : (cells[(j * width + i) * 2] ?? never);
}

/** Eaves and steps go with their house. */
const eaves = 0.8;

function isOver([centreX, centreZ, width, depth, turn]: Footprint, x: number, z: number): boolean {
  const [dx, dz] = [x - centreX, z - centreZ];
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return (
    Math.abs(dx * cos - dz * sin) <= width / 2 + eaves &&
    Math.abs(dx * sin + dz * cos) <= depth / 2 + eaves
  );
}

export interface Landing {
  readonly lands: number;
  readonly fallsFrom: number;
  /** The height of the ground under a piece. Null for what is loose on the map. */
  readonly ground: number | null;
}

interface Taken {
  readonly part: Footprint;
  readonly landing: Landing;
}

/** Which parts are near each spot, so that nobody has to ask all of them. */
const block = 8;
const blockOf = (x: number, z: number) => Math.floor(x / block) * 4096 + Math.floor(z / block);
const near = new Map<number, Taken[]>();
for (const { parts, lands, gap = 0, fallsFrom, at } of pieces) {
  for (const [index, part] of parts.entries()) {
    const [x, z, width, depth] = part;
    const radius = Math.hypot(width, depth) / 2 + eaves * 1.5;
    const taken = { part, landing: { lands: lands + index * gap, fallsFrom, ground: at[1] } };
    for (let i = Math.floor((x - radius) / block); i <= Math.floor((x + radius) / block); i++) {
      for (let j = Math.floor((z - radius) / block); j <= Math.floor((z + radius) / block); j++) {
        const key = i * 4096 + j;
        near.set(key, [...(near.get(key) ?? []), taken]);
      }
    }
  }
}

/**
 * When something touches the ground, by where it stands. What belongs to a piece comes with it.
 * The rest, such as a house on the road or a tree, comes behind the colour.
 */
export function landingAt(map: TimeMap, x: number, z: number): Landing {
  for (const { part, landing } of near.get(blockOf(x, z)) ?? []) {
    if (isOver(part, x, z)) return landing;
  }
  // Two metres at a time, so that the walls of a small house do not go each one its own way
  const [i, j] = [Math.floor(x / 2), Math.floor(z / 2)];
  const chance = noise(i * 1.7 + 0.5, j * 2.3 + 0.5);
  const [cellX, cellZ] = [i * 2 + 1, j * 2 + 1];
  const withColour = inkAt(map, cellX, cellZ) + 0.95 + chance * 0.35;
  const withLight =
    lightArrives(Math.hypot(cellX - lighthouse.x, cellZ - lighthouse.z)) + landingSeconds * 0.9;
  return {
    lands: Math.min(withColour, withLight),
    fallsFrom: 2.6 + chance * 2,
    ground: null,
  };
}
