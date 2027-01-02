/**
 * What is heard over the music of the trailer. Few things, always under it, and each one tied to the name of its shot:
 * if a shot moves, its sound goes with it, and if a film does not have it, neither is it heard.
 */
import type { InEachLanguage } from './words.ts';

export interface Effect {
  /** The shot where it is seen. */
  readonly shot: string;
  /** Its name in the sounds of the site, or in `art/sounds/takes` if only the film has it. */
  readonly sound: string;
  /** Which of its takes: the same blow twice sounds like a machine. */
  readonly take?: number;
  /** Seconds after the shot begins. */
  readonly at: number;
  /** For how long. It may go a bit over the next shot, as what is heard does. */
  readonly seconds: number;
  /** Seconds of the recording that are left out. */
  readonly skips?: number;
  /** What it takes to go. */
  readonly fades?: number;
  /**
   * How many decibels under the music of that moment. It is the whole of it: in the part of the sound where the band has
   * nothing, it is over it, and that is why it is heard.
   */
  readonly under: number;
  /** For who does not hear it. Only what matters. */
  readonly says?: InEachLanguage;
}

export const effects: readonly Effect[] = [
  // The music is far away and has no treble yet, so a pencil is heard with very little
  { shot: 'opening', sound: 'pencil', at: 0, seconds: 3.4, skips: 0.1, fades: 0.8, under: 6 },
  // When the lamp of the lighthouse is lit
  {
    shot: 'opening',
    sound: 'foghorn',
    at: 6.5,
    seconds: 3.5,
    fades: 1.2,
    under: 3,
    says: { es: 'La sirena del faro', gl: 'A serea do faro', en: 'The foghorn of the lighthouse' },
  },
  // The first cut is a blow, and a blow needs something that falls
  { shot: 'skim', sound: 'stone', at: 0, seconds: 2.2, fades: 0.8, under: 3 },
  { shot: 'skim', sound: 'sea', at: 0, seconds: 2.2, skips: 4, fades: 0.5, under: 4 },
  { shot: 'speedboat', sound: 'outboards', at: 0, seconds: 1.3, fades: 0.4, under: 5 },
  { shot: 'speedboat', sound: 'outboards', take: 1, at: 1, seconds: 1.2, fades: 0.5, under: 6 },
  {
    shot: 'whale',
    sound: 'breath',
    at: 0.05,
    seconds: 2,
    fades: 0.7,
    under: 4,
    says: { es: 'Una ballena respira', gl: 'Unha balea respira', en: 'A whale breathes' },
  },
  { shot: 'forge', sound: 'welding', at: 0, seconds: 1.05, skips: 2, fades: 0.1, under: 6 },
  {
    shot: 'football',
    sound: 'goal',
    at: 0.2,
    seconds: 1.9,
    fades: 0.9,
    under: 5,
    says: { es: 'Gol', gl: 'Gol', en: 'Goal' },
  },
  {
    shot: 'fiesta',
    sound: 'firework',
    at: 0.1,
    seconds: 2.2,
    fades: 0.8,
    under: 3,
    says: { es: 'Fuegos artificiales', gl: 'Fogos de artificio', en: 'Fireworks' },
  },
  // Their light is brighter in these two frames than in any other
  {
    shot: 'duel',
    sound: 'clash',
    at: 0.62,
    seconds: 1,
    fades: 0.5,
    under: 4,
    says: { es: 'Chocan las espadas', gl: 'Chocan as espadas', en: 'The swords clash' },
  },
  { shot: 'duel', sound: 'clash', take: 1, at: 1.52, seconds: 1, fades: 0.5, under: 4 },
];

/** What is heard of a film, and at which second of it. What is not in it, or comes when its shot has gone, is not. */
export function heardIn(
  cuts: readonly { readonly name: string; readonly at: number; readonly seconds: number }[],
): readonly (Effect & { readonly second: number })[] {
  return effects.flatMap((effect) => {
    const shot = cuts.find(({ name }) => name === effect.shot);
    if (!shot || effect.at >= shot.seconds) return [];
    return [Object.assign({}, effect, { second: shot.at + effect.at })];
  });
}
