import { groundArea } from '@bpaz/map-data';

import { type Paint, painted } from './amendments.ts';
import type { Stretch } from './rivers.ts';
import { distanceTo, path, roomOf, type Shape } from './shapes.ts';

const { west, east, north, south } = groundArea;

/** The picture of the ground: three numbers for each point, row by row from the north. */
export interface Picture {
  readonly data: Uint8Array;
  readonly width: number;
  readonly height: number;
}

type Colour = readonly [red: number, green: number, blue: number];

/** What each paint looks like in the light of noon, and how much it changes from spot to spot. */
const inks: Readonly<
  Record<Exclude<Paint, 'grass' | 'floor'> | 'bank', { colour: Colour; uneven: number }>
> = {
  gravel: { colour: [184, 168, 138], uneven: 0.26 },
  earth: { colour: [150, 122, 88], uneven: 0.3 },
  sand: { colour: [205, 188, 152], uneven: 0.18 },
  lawn: { colour: [115, 151, 35], uneven: 0.2 },
  bank: { colour: [122, 114, 90], uneven: 0.45 },
};

const fraction = (value: number) => value - Math.floor(value);
const grain = (x: number, z: number) => fraction(Math.sin(x * 127.1 + z * 311.7) * 43_758.5453);

/** Smooth noise from 0 to 1, with a spot every metre divided by its size. */
function noise(x: number, z: number): number {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - i, z - j].map((value) => value * value * (3 - 2 * value));
  const [a, b] = [u ?? 0, v ?? 0];
  const top = grain(i, j) * (1 - a) + grain(i + 1, j) * a;
  const bottom = grain(i, j + 1) * (1 - a) + grain(i + 1, j + 1) * a;
  return top * (1 - b) + bottom * b;
}
const uneven = (x: number, z: number) =>
  0.5 * noise(x * 1.3, z * 1.3) + 0.3 * noise(x * 4.1, z * 4.1) + 0.2 * noise(x * 13, z * 13);

const smooth = (from: number, to: number, value: number) => {
  const amount = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return amount * amount * (3 - 2 * amount);
};

const inkOf =
  (name: keyof typeof inks) =>
  (x: number, z: number): Colour => {
    const { colour, uneven: much } = inks[name];
    const light =
      1 + (uneven(x, z) - 0.5) * much * 1.6 + (grain(x * 41, z * 41) - 0.5) * much * 0.5;
    return [colour[0] * light, colour[1] * light, colour[2] * light];
  };

export function paintGround(
  { data, width, height }: Picture,
  rivers: readonly (readonly Stretch[])[],
): void {
  const eachX = width / (east - west);
  const eachZ = height / (south - north);
  // `slice` would not do: of a buffer of Node it gives the same points, and not a copy
  const untouched = Uint8Array.from(data);

  /** Every point of a shape, with how much of the paint gets there. */
  function visit(
    where: Shape,
    {
      ragged,
      soft,
      except,
    }: { readonly ragged: number; readonly soft: number; readonly except?: Shape },
    each: (at: number, amount: number, x: number, z: number) => void,
  ): void {
    const room = roomOf(where, 0.6 + soft);
    const [left, right] = [(room.west - west) * eachX, (room.east - west) * eachX];
    const [top, bottom] = [(room.north - north) * eachZ, (room.south - north) * eachZ];
    for (let row = Math.max(0, Math.floor(top)); row < Math.min(height, bottom); row++) {
      for (let column = Math.max(0, Math.floor(left)); column < Math.min(width, right); column++) {
        const [x, z] = [west + (column + 0.5) / eachX, north + (row + 0.5) / eachZ];
        const edge = distanceTo(where, x, z) + (uneven(x * 1.7, z * 1.7) - 0.5) * ragged * 2;
        const allowed = except ? smooth(-0.04, 0.1, distanceTo(except, x, z)) : 1;
        const amount = smooth(soft, -soft, edge) * allowed;
        if (amount > 0) each(row * width + column, amount, x, z);
      }
    }
  }
  function blend(at: number, colour: Colour, amount: number): void {
    for (const channel of [0, 1, 2] as const) {
      const before = data[at * 3 + channel] ?? 0;
      data[at * 3 + channel] = Math.round(before + (colour[channel] - before) * amount);
    }
  }
  // Rows of a river overlap: each point gets its bank once, or it would be as dark as a road
  const banks = new Map<number, number>();
  for (const river of rivers) {
    for (let index = 1; index < river.length; index++) {
      const [from, to] = [river[index - 1], river[index]];
      if (!from || !to) continue;
      const bank = path(to.width + 0.5, [from.x, from.z], [to.x, to.z]);
      visit(bank, { ragged: 0.22, soft: 0.12 }, (at, amount) => {
        banks.set(at, Math.max(banks.get(at) ?? 0, amount));
      });
    }
  }
  const bankInk = inkOf('bank');
  for (const [at, amount] of banks) {
    const [x, z] = [west + ((at % width) + 0.5) / eachX, north + at / width / eachZ];
    blend(at, bankInk(x, z), amount * 0.6);
  }
  for (const { where, with: paint, from, except, ragged = 0.12, strength = 1 } of painted) {
    if (paint === 'grass' || paint === 'floor') {
      const [dx = 0, dz = 0] = from ?? [];
      const offset = Math.round(dz * eachZ) * width + Math.round(dx * eachX);
      // Grass is so soft at the edge that nobody sees where it starts. A floor is as it was before all the works
      const [before, edge] =
        paint === 'floor'
          ? [untouched, { ragged: 0, soft: 0.03 }]
          : [Uint8Array.from(data), { ragged: 0.8, soft: 0.6 }];
      visit(where, { ...edge, ...(except ? { except } : {}) }, (at, amount) => {
        const copied = [0, 1, 2].map((channel) => before[(at + offset) * 3 + channel] ?? 0);
        blend(at, [copied[0] ?? 0, copied[1] ?? 0, copied[2] ?? 0], amount * strength);
      });
      continue;
    }
    const ink = inkOf(paint);
    visit(where, { ragged, soft: paint === 'lawn' ? 0.2 : 0.07 }, (at, amount, x, z) => {
      blend(at, ink(x, z), amount * strength);
    });
  }
}
