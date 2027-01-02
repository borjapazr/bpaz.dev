/**
 * Writes the captions of the trailer: what the big words say, for who does not read Spanish, and what is heard. They are
 * apart from the films, so a word is changed without making any of them again.
 *
 * Usage: `mise run film:captions`. To see them first: node tools/film/captions.ts [<folder>]
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { heardIn } from './effects.ts';
import { shots } from './shots.ts';
import { type Cut, tallShots, timelineOf } from './timeline.ts';
import { goodbye, type InEachLanguage, type Language, languages, said } from './words.ts';

export interface Cue {
  readonly from: number;
  readonly to: number;
  readonly text: string;
  /** Up there, because what it translates is big and it is down here. */
  readonly isHigh?: boolean;
}

/** What the music does, from the shot where it begins to do it. */
const music: readonly (readonly [shot: string, says: InEachLanguage])[] = [
  [
    'opening',
    {
      es: 'La música suena a lo lejos',
      gl: 'A música soa ao lonxe',
      en: 'The music sounds far away',
    },
  ],
  ['skim', { es: 'Toca toda la banda', gl: 'Toca toda a banda', en: 'The whole band plays' }],
  ['jen', { es: 'La música se aleja', gl: 'A música afástase', en: 'The music steps back' }],
  ['nightfall', { es: 'Vuelve, y crece', gl: 'Volve, e medra', en: 'It comes back, and grows' }],
  ['granary', { es: 'Todos a la vez', gl: 'Todos á vez', en: 'Everybody at once' }],
  ['farewell', { es: 'La última vuelta', gl: 'A última volta', en: 'One last time round' }],
];
/** Nobody reads anything in less, and a note about the music has nothing else to say after this. */
export const [shortest, longest] = [1.4, 3.5];

/**
 * The words and the blows are when they are. What the music does is said in the first gap that they leave: two things at
 * once are two things that nobody reads.
 */
export function cuesOf(
  { cuts, end }: { readonly cuts: readonly Cut[]; readonly end: number },
  language: Language,
): readonly Cue[] {
  const startOf = (shot: string) => cuts.find(({ name }) => name === shot)?.at;
  const words = Object.entries(said).flatMap(([shot, texts]): Cue[] => {
    const cut = cuts.find(({ name }) => name === shot);
    // In Spanish they are already in the picture, and they are big
    if (!cut || language === 'es') return [];
    return [{ from: cut.at, to: cut.at + cut.seconds, text: texts[language], isHigh: true }];
  });
  const last = startOf(goodbye.shot);
  if (last !== undefined && language !== 'es') {
    words.push({ from: last + goodbye.invitation, to: end, text: goodbye.says[language] });
  }
  const blows = heardIn(cuts).flatMap(({ second, seconds, says }): Cue[] =>
    says
      ? [{ from: second, to: second + Math.max(seconds, shortest), text: `[${says[language]}]` }]
      : [],
  );
  const fixed: Cue[] = [];
  for (const cue of [...words, ...blows].toSorted((a, b) => a.from - b.from)) {
    const before = fixed.at(-1);
    // The echo of a blow is not worth a line when there is something else to read
    if (before && before.to > cue.from) fixed[fixed.length - 1] = { ...before, to: cue.from };
    fixed.push(cue);
  }
  const notes = music.flatMap(([shot, says], index): Cue[] => {
    const begins = startOf(shot);
    if (begins === undefined) return [];
    const until = startOf(music[index + 1]?.[0] ?? '') ?? end;
    const meanwhile = fixed.filter(({ from, to }) => to > begins && from < until);
    let from = begins;
    for (const cue of [...meanwhile, { from: until, to: until }]) {
      if (cue.from - from >= shortest) {
        const to = Math.min(cue.from, from + longest);
        return [{ from, to, text: `♪ ${says[language]} ♪` }];
      }
      from = Math.max(from, cue.to);
    }
    return [];
  });
  return [...fixed, ...notes].toSorted((a, b) => a.from - b.from);
}

const clock = (seconds: number) =>
  `00:${String(Math.floor(seconds / 60)).padStart(2, '0')}:${(seconds % 60).toFixed(3).padStart(6, '0')}`;

export const written = (cues: readonly Cue[]) => {
  const all = cues.map(
    ({ from, to, text, isHigh = false }) =>
      `${clock(from)} --> ${clock(to)}${isHigh ? ' line:10%' : ''}\n${text}`,
  );
  return `WEBVTT\n\n${all.join('\n\n')}\n`;
};

export async function writeCaptions(folder: string): Promise<void> {
  await mkdir(folder, { recursive: true });
  const films = { wide: timelineOf(shots), tall: timelineOf(tallShots) };
  await Promise.all(
    Object.entries(films).flatMap(([name, film]) =>
      languages.map((language) =>
        writeFile(path.join(folder, `${name}.${language}.vtt`), written(cuesOf(film, language))),
      ),
    ),
  );
}

if (import.meta.main) {
  const [folder = 'apps/web/public/trailer'] = parseArgs({ allowPositionals: true }).positionals;
  await writeCaptions(folder);
  console.log(`${folder}: the captions of two films in ${String(languages.length)} languages`);
}
