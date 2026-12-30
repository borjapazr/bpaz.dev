import type { Point3 } from '../camera.ts';
import type { Pitch } from './match.ts';

/** The pitch where every match is played, in its own metres: a smaller stadium is the same one from farther. */
export const pitch: Pitch = { long: 2.6, wide: 1.65 };

/** A bank of seats: the first row, and how each one is behind and over the last one. */
interface Bank {
  /** From the middle of the pitch to the first row, and half of how long each row is. */
  readonly from: number;
  readonly half: number;
  readonly rows: number;
}

interface Kit {
  readonly shirt: string;
  /** The other colour of the shirt, if it has stripes. */
  readonly stripes?: string;
  readonly shorts: string;
}

export interface Stadium {
  readonly name: 'riazor' | 'balaidos';
  /** The middle of its pitch, on the grass. */
  readonly at: Point3;
  readonly turn: number;
  /** How big it is next to the biggest one. */
  readonly size: number;
  /** Two along the pitch and two behind the goals. In the metres of the pitch. */
  readonly along: Bank;
  readonly behind: Bank;
  readonly row: { readonly back: number; readonly up: number; readonly first: number };
  readonly kits: readonly [home: Kit, away: Kit];
  /** Of who comes to see them. The first one is of most of them. */
  readonly scarves: readonly string[];
  /** The one of Riazor has its goals, and the other one was built without them. */
  readonly hasGoals: boolean;
}

/** Measured on their pieces, with the seats that they have. */
export const stadiums: readonly Stadium[] = [
  {
    name: 'riazor',
    at: { x: 25, y: 2.36, z: -60.6 },
    turn: 0.12,
    size: 1,
    along: { from: 1.98, half: 2.9, rows: 8 },
    behind: { from: 3.02, half: 1.64, rows: 6 },
    row: { back: 0.25, up: 0.2, first: 0.31 },
    kits: [
      { shirt: '#2a62d8', stripes: '#f4f6fb', shorts: '#2a55b8' },
      { shirt: '#d8432f', shorts: '#f2efe8' },
    ],
    scarves: ['#2a62d8', '#f0f3fa', '#1b3f9c', '#4a4f5c', '#b8a07a', '#7a3b34'],
    hasGoals: true,
  },
  {
    name: 'balaidos',
    at: { x: -17.94, y: 3.57, z: 63.59 },
    turn: 0.911,
    size: 0.66,
    along: { from: 2.06, half: 3.1, rows: 7 },
    behind: { from: 3.12, half: 1.86, rows: 7 },
    row: { back: 0.235, up: 0.205, first: 0.2 },
    kits: [
      { shirt: '#7fbfe8', shorts: '#f4f6fb' },
      { shirt: '#2f3a34', stripes: '#e8c23a', shorts: '#2f3a34' },
    ],
    scarves: ['#7fbfe8', '#f0f3fa', '#4a92c8', '#4a4f5c', '#c2546a', '#3f5a48'],
    hasGoals: false,
  },
];

/** Somebody who has come to see it, from the middle of the pitch and in its metres. */
export interface Fan extends Point3 {
  /** Towards the grass. */
  readonly turn: number;
  readonly scarf: string;
  /** A number of their own, from 0 to 1: nobody jumps at the same time as who is next to them. */
  readonly own: number;
}

/** Room for one, and how many of ten seats are taken. */
const seat = 0.21;
const taken = 0.62;

const luck = (...of: readonly number[]): number => {
  const mixed = Math.sin(of.reduce((sum, one, index) => sum + one * (12.9898 + index * 65.233), 1));
  return mixed * 43_758.5453 - Math.floor(mixed * 43_758.5453);
};

/** Who is on the seats, and always the same ones. */
export function fansOf({ along, behind, row, scarves }: Stadium): readonly Fan[] {
  const banks = [
    { bank: along, turn: Math.PI },
    { bank: along, turn: 0 },
    { bank: behind, turn: -Math.PI / 2 },
    { bank: behind, turn: Math.PI / 2 },
  ];
  return banks.flatMap(({ bank, turn }, side) =>
    Array.from({ length: bank.rows }, (_, index) => {
      const seats = Math.floor((bank.half * 2) / seat);
      return Array.from({ length: seats }, (_unused, place) => {
        const own = luck(side, index, place);
        if (own > taken) return [];
        const aside = (place + 0.5) * seat - bank.half + (luck(place, side, index) - 0.5) * 0.05;
        const back = bank.from + index * row.back;
        const which = luck(index, place, side);
        return {
          // They look to where they turn, so their seat is behind them
          x: -Math.sin(turn) * back + Math.cos(turn) * aside,
          y: row.first + index * row.up,
          z: -Math.cos(turn) * back - Math.sin(turn) * aside,
          turn,
          scarf:
            scarves[which < 0.55 ? 0 : 1 + (Math.floor(which * 97) % (scarves.length - 1))] ??
            '#fff',
          own: own / taken,
        };
      }).flat();
    }).flat(),
  );
}

/** Seconds between a wave of the stands and the next one, and how long it takes to go round. */
const wave = { every: 34, lasts: 7 } as const;

/** Where the wave is, as an angle round the pitch, or null when everybody is sitting. */
export function waveAt(seconds: number): number | null {
  const time = ((seconds % wave.every) + wave.every) % wave.every;
  return time > wave.lasts ? null : (time / wave.lasts) * Math.PI * 2 - Math.PI;
}

/** From farther than this, in metres, a player is a dot. */
const farthest = 85;

/** How much of a match reaches somebody, from 0 to 1. Without anybody near it is not played. */
export const nearnessTo = ({ at }: Stadium, from: Point3): number =>
  Math.max(0, 1 - Math.hypot(from.x - at.x, from.y - at.y, from.z - at.z) / farthest);
