import type { FieldState } from '@bpaz/contracts';

/** The fields of Galicia on a day of the year. Everything goes from 0 to 1. */
export interface Season {
  /** How high the corn is, from the seed to over the head of a person. */
  readonly corn: number;
  readonly tassels: number;
  readonly cobs: number;
  /** From green to straw. */
  readonly dry: number;
  /** How much of the field has been picked. */
  readonly picked: number;
  readonly stubble: number;
  /** The land does not rest: in winter it has turnips, and then their greens go to flower. */
  readonly turnips: number;
  readonly flowers: number;
  /** Leaves on the vines. */
  readonly vines: number;
  /** How much of autumn there is in the woods. Oaks keep their dry leaves all winter. */
  readonly woods: number;
}

const soft = (day: number, from: number, to: number) => {
  const amount = Math.min(1, Math.max(0, (day - from) / (to - from)));
  return amount * amount * (3 - 2 * amount);
};

/** By day of the year, from 1. Corn is sown between April and May and picked in September. */
export function seasonOn(day: number): Season {
  const isGrowing = day >= 118 && day <= 300;
  return {
    corn: isGrowing ? 0.03 + 0.97 * soft(day, 116, 214) : 0,
    tassels: isGrowing ? soft(day, 190, 212) : 0,
    cobs: isGrowing ? soft(day, 205, 236) : 0,
    dry: isGrowing ? soft(day, 228, 262) : 0,
    picked: isGrowing ? soft(day, 258, 276) : 1,
    stubble: day >= 259 && day <= 312 ? 1 : 0,
    turnips: day >= 295 ? soft(day, 295, 335) : 1 - soft(day, 88, 104),
    flowers: soft(day, 38, 58) * (1 - soft(day, 92, 104)),
    vines: soft(day, 95, 135) * (1 - soft(day, 305, 335)),
    woods: Math.max(
      soft(day, 278, 318) * (1 - 0.45 * soft(day, 332, 362)),
      0.55 * (1 - soft(day, 82, 112)),
    ),
  };
}

/** The last day of each one, in the order of the year. After the stubble the land rests again. */
const until: readonly (readonly [FieldState, number])[] = [
  ['resting', 104],
  ['ploughed', 117],
  ['sown', 149],
  ['growing', 189],
  ['flowering', 213],
  ['full', 239],
  ['ripening', 257],
  ['harvest', 275],
  ['stubble', 294],
];

/** What a neighbour would say of the cornfield today. */
export function fieldOn(day: number): FieldState {
  return until.find(([, last]) => day <= last)?.[0] ?? 'resting';
}
