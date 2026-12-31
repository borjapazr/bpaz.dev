/** Who fishes in the rías. Each one is modelled in `art/pieces/boats.py`, with its trade on it. */
export const boatKinds = ['trawler', 'seiner', 'potter', 'mussel', 'dorna', 'launch'] as const;
export type BoatKind = (typeof boatKinds)[number];

/** Something that works on the open sea. */
export interface Offshore {
  readonly kind: BoatKind | 'raft';
  readonly x: number;
  readonly z: number;
  /** 0 looks to the east. */
  readonly turn: number;
  /**
   * Who does not stay there goes round its own water, by its right: how long and how wide its round is, from the middle,
   * and at how many metres a second.
   */
  readonly sails?: { readonly along: number; readonly across: number; readonly speed: number };
}

/**
 * Who is on the sea at the left of the country. They are there to be seen and nothing else: nobody can press them. The
 * drawing of the website has the same ones in the same places, which is where they are when somebody arrives. They keep
 * clear of the buoys, of the ways of the boats and of whoever comes up from under the water: there is a test in
 * `apps/web/src/world/domain/life/offshore.test.ts`.
 */
export const offshore: readonly Offshore[] = [
  { kind: 'seiner', x: -91, z: -26, turn: 2.3 },
  { kind: 'raft', x: -99, z: -5, turn: 0.5 },
  { kind: 'raft', x: -106.5, z: -4, turn: 0.62 },
  { kind: 'launch', x: -74, z: -95, turn: -0.6, sails: { along: 9, across: 3.5, speed: 2.2 } },
  { kind: 'potter', x: -104, z: -88, turn: -0.8, sails: { along: 10, across: 5, speed: 1.3 } },
  { kind: 'raft', x: -112, z: -57, turn: 0.4 },
  { kind: 'raft', x: -105, z: -55, turn: 0.52 },
  { kind: 'dorna', x: -118, z: -14, turn: 1.9, sails: { along: 7, across: 3.5, speed: 1.2 } },
  { kind: 'trawler', x: -126, z: -30, turn: 2 },
  { kind: 'seiner', x: -133, z: -98, turn: 2.5, sails: { along: 14, across: 7, speed: 1.6 } },
  { kind: 'raft', x: -138, z: -44, turn: 0.45 },
  { kind: 'launch', x: -138, z: -166, turn: -0.5, sails: { along: 13, across: 6, speed: 3 } },
  { kind: 'dorna', x: -158, z: -132, turn: 1.2, sails: { along: 8, across: 4, speed: 1.3 } },
  { kind: 'potter', x: -150, z: -62, turn: -0.7 },
  // To the north, which is what the general view has at its left
  { kind: 'potter', x: -56, z: -122, turn: 2.6, sails: { along: 9, across: 4.5, speed: 1.3 } },
  { kind: 'raft', x: -40, z: -138, turn: 0.35 },
  { kind: 'raft', x: -32, z: -143, turn: 0.45 },
  { kind: 'mussel', x: -16, z: -134, turn: 3.3, sails: { along: 7, across: 4, speed: 1.1 } },
  { kind: 'trawler', x: -12, z: -166, turn: -0.5, sails: { along: 16, across: 7, speed: 1.6 } },
  { kind: 'launch', x: -44, z: -186, turn: 1, sails: { along: 14, across: 6, speed: 3 } },
  { kind: 'seiner', x: -30, z: -238, turn: 2.2 },
  { kind: 'dorna', x: 14, z: -214, turn: -0.3, sails: { along: 13, across: 6, speed: 1.4 } },
  { kind: 'trawler', x: 46, z: -276, turn: 0.5, sails: { along: 20, across: 8, speed: 1.7 } },
];

/** A way over the sea that comes back to where it begins: nobody comes out of nothing, and nobody is gone. */
export interface Circuit {
  /** Who goes along it, one after another and with the same water between them. */
  readonly boats: readonly BoatKind[];
  /** Metres in a second, where it is straight. */
  readonly speed: number;
  readonly points: readonly (readonly [x: number, z: number])[];
}

export const circuits: readonly Circuit[] = [
  {
    // In by the north of the Cíes, down between them and the land, and out by the south. All by the same side
    boats: ['trawler'],
    speed: 2.3,
    points: [
      [-62, 40.4],
      [-52, 38.4],
      [-44.4, 37],
      [-38.8, 36.7],
      [-35.2, 37.7],
      [-33, 40.6],
      [-32, 44.8],
      [-30.3, 49.4],
      [-29.8, 53],
      [-29.9, 57.4],
      [-30.7, 61.6],
      [-32.2, 66],
      [-35.4, 70.8],
      [-41, 74.2],
      [-49, 75.8],
      [-58, 76.2],
      [-67.6, 73.2],
      [-74.6, 66.4],
      [-77.4, 57.4],
      [-74.6, 48],
      [-69.4, 42.6],
    ],
  },
  {
    // From the sea to the door of the marina of A Coruña and out again, round the Tower
    boats: ['seiner'],
    speed: 2.5,
    points: [
      [54, -103.4],
      [57, -96.6],
      [57.2, -88],
      [56.7, -81.6],
      [56.9, -77.6],
      [58.7, -75.4],
      [60.9, -77.2],
      [61.2, -82],
      [60.6, -89],
      [60.8, -97],
      [59.4, -105.6],
      [52, -113.4],
      [38, -119.4],
      [18, -122],
      [-4, -120.6],
      [-22, -116.4],
      [-33, -110.4],
      [-34.4, -103.6],
      [-26, -100],
      [-9, -101.6],
      [11, -105],
      [31, -107.6],
      [46, -106.8],
    ],
  },
  {
    // In front of whoever looks at the whole country
    boats: ['launch'],
    speed: 5.6,
    points: [
      [-100, 97],
      [-94, 88.6],
      [-80, 85.4],
      [-64, 87],
      [-53, 92.4],
      [-51, 99.6],
      [-60, 105.6],
      [-76, 107.4],
      [-92, 104.6],
    ],
  },
];
