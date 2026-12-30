import { box, disc, path, type Shape } from './shapes.ts';

/** Something of a piece that goes away. */
export interface TakenAway {
  readonly file: string;
  /** The name that whoever modelled it gave to that part. */
  readonly name: RegExp;
  /** And what it is made of, when only a part of it goes. */
  readonly madeOf?: RegExp;
  /** Only what has its middle here. Without it, everything with that name. */
  readonly within?: Shape;
  /** And between these heights. */
  readonly between?: readonly [low: number, high: number];
  /** It is many times the same thing, and what goes is some of its copies. */
  readonly isOfMany?: true;
}

/** Something of a piece that is right, but in the wrong place. */
export interface Moved extends TakenAway {
  readonly within: Shape;
  /** From where to where. It turns round the first one, in radians and against the clock. */
  readonly from: readonly [x: number, z: number];
  readonly to: readonly [x: number, z: number];
  readonly turn?: number;
}

/** Ground that is made flat, as a digger does, with a bank round it. */
export interface Levelled {
  readonly where: Shape;
  readonly height: number;
  /** How wide the bank is. */
  readonly bank: number;
}

/** Ground that must not come over a slope: a stair, for example. */
export interface Trench {
  readonly from: readonly [x: number, y: number, z: number];
  readonly to: readonly [x: number, y: number, z: number];
  readonly width: number;
}

export type Paint = 'gravel' | 'earth' | 'sand' | 'grass';

export interface Painted {
  readonly where: Shape;
  readonly with: Paint;
  /** For the grass: from where it is copied, so that it is the one of that meadow. */
  readonly from?: readonly [east: number, south: number];
  /** What it never covers. */
  readonly except?: Shape;
  /** How ragged its edge is, in metres. */
  readonly ragged?: number;
  /** How much of what was there is still seen: 1 is nothing. */
  readonly strength?: number;
}

/** What was in the way. */
export const takenAway: readonly TakenAway[] = [
  // Four bikes that could not be ridden. The ones of `art/pieces/toys.py` can
  { file: 'stones', name: /^bicis$/ },
  // The dinosaur of box, that could not move. The one of `art/pieces/winks.py` can
  { file: 'vigo', name: /^dinoseto$/, between: [2.6, 5.1] },
  // Cows made of boxes. The ones of `art/pieces/herd.py` come instead
  { file: 'details', name: /^vacas$/ },
  // The lights of the hórreo, cubes stuck on its boards. The ones of `scene/life/rack.ts` go in rows, and carry something
  { file: 'details', name: /^hórreo$/, madeOf: /^night$/ },
  // The old quay by the lighthouse. Its kerb was a wall between the lane, the ramp and the steps
  { file: 'lighthouse', name: /^puerto$/ },
  // The parapet of the footbridge went on into the roundabout
  { file: 'lighthouse', name: /^pasarela$/, within: disc(-40, 2.7, 2.5) },
  // In A Coruña, both gangways ended against a railing with no gate, as steep as a ladder
  { file: 'coruna', name: /^coruña$/, within: box(42.3, -66, 1.2, 0.9), between: [0.6, 2.2] },
  { file: 'coruna', name: /^coruña$/, within: box(42.3, -71.8, 1.2, 0.9), between: [0.6, 2.2] },
  { file: 'coruna', name: /^coruña$/, within: box(42.1, -66.19, 0.5, 1.3), between: [2.45, 3] },
  { file: 'coruna', name: /^coruña$/, within: box(42.15, -71.57, 0.5, 1.1), between: [2.45, 3] },
  // Eighteen footballers of wood, one inside of the other, and their ball: `scene/life/football.ts`
  { file: 'coruna', name: /^coruña$/, within: disc(25, -60.6, 1.6), between: [2.37, 3] },
  { file: 'coruna', name: /^coruña$/, within: disc(25, -60.6, 1.6), isOfMany: true },
  // And the castle was an island with nobody on it
  { file: 'coruna', name: /^coruña$/, within: disc(48.31, -57.69, 0.5), between: [2.45, 3] },
  // The Tower of Hercules, a column with no detail, and the rose of the winds, that was under the place
  // where cars turn round. The ones of `art/pieces/tower.py` come instead
  { file: 'coruna', name: /^coruña$/, within: disc(47.4, -88.7, 1.2), between: [6, 17] },
  { file: 'coruna', name: /^coruña$/, within: disc(47.7, -85, 0.4), between: [5.8, 6.2] },
  // Roads that ended in a bare circle of asphalt: the spa, the furancho, the hillfort and the antenna
  { file: 'roads', name: /^estradas$/, within: disc(-27.44, -1.54, 0.25) },
  { file: 'roads', name: /^estradas$/, within: disc(-6.24, 31.14, 0.25) },
  { file: 'roads', name: /^estradas$/, within: disc(-24.94, 19.66, 0.25) },
  { file: 'roads', name: /^estradas$/, within: disc(77.1, 45.66, 0.25) },
  // Where two roads reach a roundabout side by side, the kerb of one corner fell on the other one: a heap
  // of kerbstones, slabs and lines on the asphalt
  { file: 'roads', name: /^estradas$/, within: disc(29.84, -45.1, 0.28) },
  { file: 'roads', name: /^estradas$/, within: disc(16.97, 21.98, 0.36) },
  { file: 'roads', name: /^estradas$/, within: disc(12.04, 23.12, 0.14), between: [3.945, 3.99] },
  { file: 'roads', name: /^estradas$/, within: disc(12.1, 23.1, 1), between: [3.9, 3.936] },
  { file: 'roads', name: /^estradas$/, within: disc(17, 21.9, 0.7), between: [3.9, 3.936] },
  { file: 'roads', name: /^estradas$/, within: disc(29.84, -45.1, 0.9), between: [1.94, 1.96] },
  // Where the promenade ends by the Tower, the lines of the street went on into the circle
  { file: 'roads', name: /^estradas$/, within: disc(47.2, -84.96, 0.25) },
  // A bus and three cars that never moved, on a lane where others do: they went through each other
  {
    file: 'vigo',
    name: /^praza miralles$/,
    within: path(1.1, [10.6, 73.1], [12.5, 74.25]),
    between: [8.55, 9.6],
  },
  {
    file: 'vigo',
    name: /^citexvi$/,
    within: path(0.9, [12.6, 74.3], [15.2, 75.95]),
    between: [8.5, 9.06],
  },
];

export const moved: readonly Moved[] = [
  // The shelter of the campus was on the lane of the bus that it waits for
  {
    file: 'vigo',
    name: /^praza miralles$/,
    within: path(1.5, [12.9, 73.6], [14.5, 74.65]),
    between: [8.6, 9.9],
    from: [13.51, 74.1],
    to: [14.07, 73.27],
  },
  // In the square of Frades, the bench was under the tractor
  {
    file: 'details',
    name: /^vida da aldea$/,
    within: disc(38.54, -6, 0.6),
    between: [4.6, 5],
    from: [38.54, -6],
    to: [34.85, -3.55],
    turn: 1.22,
  },
];

export const levelled: readonly Levelled[] = [
  { where: disc(-26.7, -0.7, 2.7), height: 3.58, bank: 1.3 },
  // The viewpoint under the letters
  { where: disc(-7.2, -52.9, 1.9), height: 8.56, bank: 1.6 },
  // The car park of the furancho had a bite of the sea in the middle
  { where: box(-8.6, 31.4, 3.6, 1.3), height: 1.87, bank: 0.3 },
  // The rose of the winds, on the top of the hill, next to the tower
  { where: disc(43.2, -88.7, 1.75), height: 6.36, bank: 1.1 },
  // Where cars turn round under the Tower, the hill came through the asphalt
  { where: disc(47.3, -85, 1.6), height: 5.85, bank: 0.4 },
  // The hórreo of the meadow needs level ground, more than it seems
  { where: box(68.2, -27.1, 4.9, 6.2), height: 6, bank: 0.9 },
];

export const trenches: readonly Trench[] = [
  // From the bus stop of the campus to the square: the hill had swallowed half of the stairs
  { from: [12.26, 8.36, 72.8], to: [16, 10.86, 67.1], width: 2 },
  // Where the street of the Tower opens into its circle
  { from: [45.4, 5.49, -83.89], to: [46.7, 5.83, -84.66], width: 2.7 },
];

/** Houses and the road that each one has in front. Somebody has to be able to get home. */
export const drives: readonly (readonly [
  house: readonly [number, number],
  road: readonly [number, number],
])[] = [
  [
    [60.34, -32.2],
    [60.78, -34.5],
  ],
  [
    [61.24, -36.94],
    [60.78, -34.5],
  ],
  [
    [58.51, -37.3],
    [58.3, -34.82],
  ],
  [
    [55.13, -32.74],
    [55.3, -35.06],
  ],
  [
    [55.47, -37.31],
    [55.3, -35.06],
  ],
  [
    [52.89, -37.6],
    [52.8, -35.2],
  ],
  [
    [41.95, -31.77],
    [41.35, -34.33],
  ],
  [
    [40.76, -36.8],
    [41.35, -34.33],
  ],
  [
    [38.2, -35.93],
    [38.93, -33.66],
  ],
  [
    [36.78, -30.44],
    [36.09, -32.68],
  ],
  [
    [35.35, -35.09],
    [36.09, -32.68],
  ],
  [
    [21.44, -36.54],
    [20.05, -38.49],
  ],
  [
    [19.11, -34.66],
    [17.61, -36.75],
  ],
  [
    [-35.78, -15.49],
    [-37.86, -16.8],
  ],
  [
    [-36.41, -11.44],
    [-38.99, -11.5],
  ],
  [
    [-35.87, -7.89],
    [-38.34, -7.1],
  ],
  [
    [-40.82, -6.3],
    [-38.34, -7.1],
  ],
  [
    [-35.33, -5.07],
    [-37.62, -4.73],
  ],
  [
    [-7.07, 0.76],
    [-8.82, -1.32],
  ],
  [
    [-10.4, 4.17],
    [-12.44, 2.79],
  ],
  [
    [-14.19, 11.69],
    [-16.16, 10.39],
  ],
  [
    [-16.52, 14.61],
    [-18.16, 12.6],
  ],
  [
    [-19.08, 16.21],
    [-20.26, 13.93],
  ],
  [
    [46.52, 25.63],
    [44.16, 26.88],
  ],
  [
    [42, 28.02],
    [44.16, 26.88],
  ],
  [
    [47.31, 28.47],
    [45.1, 29.18],
  ],
  [
    [29.15, -35.96],
    [26.89, -37.3],
  ],
  [
    [24.71, -38.59],
    [26.89, -37.3],
  ],
  [
    [21.88, -33.81],
    [24.04, -32.61],
  ],
  [
    [42.02, 13.02],
    [42.13, 15.47],
  ],
  [
    [39.24, 17.54],
    [39.65, 15.19],
  ],
  [
    [37.22, 12.12],
    [36.7, 14.63],
  ],
  [
    [16.27, 50.26],
    [15.93, 52.7],
  ],
  [
    [18.99, 50.48],
    [18.4, 53.14],
  ],
];

/** In order: what comes later goes on top. */
export const painted: readonly Painted[] = [
  ...drives.map(([house, road]): Painted => ({ where: path(1, house, road), with: 'gravel' })),
  // The car park of the furancho. The three stones start where it ends
  { where: box(-9.9, 31.6, 4.6, 2.5, 0.06), with: 'gravel' },
  { where: disc(-6.6, 31.1, 2.1), with: 'gravel' },
  // From the road to the gate of the hillfort
  { where: disc(-24.9, 19.6, 1.9), with: 'gravel' },
  { where: path(1, [-25, 19.2], [-27, 18.8]), with: 'gravel' },
  // The observatory: its car park, its hut and the crater of Mr. Mars
  { where: disc(77.1, 45.8, 2), with: 'gravel' },
  { where: path(1, [77.4, 45.6], [79.6, 44.9], [81.2, 44.6]), with: 'gravel' },
  { where: path(0.7, [77.6, 46.2], [78.6, 47.4]), with: 'gravel' },
  { where: disc(-7.2, -52.9, 1.6), with: 'gravel' },
  { where: disc(43.4, -88.7, 1.95), with: 'gravel', ragged: 0.12 },
  { where: path(0.6, [-7.6, -53.6], [-8.6, -55.4]), with: 'earth' },
  // The stairs of the campus get to its square
  { where: path(1.9, [15.8, 67.4], [16.9, 65.7]), with: 'gravel' },
  // To the beach, from the roundabout
  { where: path(0.9, [-33.8, -43.2], [-34.4, -47.6]), with: 'sand' },
  // The fiesta has a way in, and a field where to leave the car
  { where: box(74, -25.9, 2.8, 3), with: 'gravel', ragged: 0.3 },
  {
    where: path(1.8, [73, -13.6], [75.6, -13.8], [84.4, -13.6]),
    with: 'earth',
    ragged: 0.4,
    strength: 0.6,
  },
  // Frades: the square is a circle, and it had a tongue of earth towards the road
  {
    where: box(40.35, -6.75, 3, 1.8),
    with: 'grass',
    from: [-4.2, -0.6],
    except: disc(38.4, -2.25, 4.36),
  },
  // The brothers play on this meadow, and between their goalposts there is less grass
  { where: box(32.3, -7, 4.4, 3.6), with: 'earth', ragged: 0.7, strength: 0.22 },
];

export interface Parked {
  readonly x: number;
  readonly z: number;
  /** Where its nose looks: to the east with none, and against the clock from there. */
  readonly turn: number;
  readonly colour: string;
}

const [toNorth, toSouth] = [Math.PI / 2, -Math.PI / 2];

/** A car park with no cars is a stain on the map. */
export const parked: readonly Parked[] = [
  // The furancho, with their noses against the wall
  { x: -11.4, z: 31.05, turn: toSouth, colour: '#b8322a' },
  { x: -10.4, z: 30.98, turn: toSouth, colour: '#e9e7e0' },
  { x: -9.4, z: 31.05, turn: toNorth, colour: '#2b3f5a' },
  // The hillfort and the observatory
  { x: -25.7, z: 20.5, turn: 0.9, colour: '#4a5a4a' },
  { x: 75.8, z: 47.3, turn: 0.35, colour: '#9aa3a8' },
  // The field of the fiesta
  { x: 76.2, z: -14.7, turn: toNorth, colour: '#e9e7e0' },
  { x: 77.45, z: -14.65, turn: toNorth, colour: '#1b2329' },
  { x: 78.7, z: -14.75, turn: toSouth, colour: '#b8322a' },
  { x: 81.2, z: -14.7, turn: toNorth, colour: '#5f6f7c' },
  { x: 82.4, z: -14.68, turn: toNorth, colour: '#d9dcdc' },
  { x: 77.1, z: -12.45, turn: toSouth, colour: '#2b3f5a' },
  { x: 79.6, z: -12.4, turn: toSouth, colour: '#9aa3a8' },
  { x: 80.85, z: -12.5, turn: toNorth, colour: '#4a5a4a' },
  { x: 83.3, z: -12.45, turn: toSouth, colour: '#e9e7e0' },
  // Two customers of the hairdresser's
  { x: 35.05, z: -24.54, turn: toSouth - 0.08, colour: '#b8322a' },
  { x: 34.2, z: -24.69, turn: toNorth + 0.05, colour: '#d9dcdc' },
  // Next to some houses that have room
  { x: -8.3, z: 1.9, turn: 0.75, colour: '#d9dcdc' },
  { x: 43.9, z: 13.2, turn: toSouth, colour: '#b8322a' },
  { x: 14.5, z: 50.6, turn: toSouth, colour: '#2b3f5a' },
  { x: 30.4, z: -34.6, turn: 2.6, colour: '#e9e7e0' },
];
