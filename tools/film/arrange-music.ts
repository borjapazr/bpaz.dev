/**
 * Makes the music of the film out of a short piece. A model plays twenty seconds very well and a minute not so
 * well, and it comes in when it wants. So it is asked for a verse, a rise and a chorus, and they are put
 * here, by whole bars, where the picture needs them: far away until the country is there, a blow on the first
 * cut, a stop when somebody asks, and the chorus for what nobody announces.
 *
 * Usage: node tools/film/arrange-music.ts [--tall] <file>…     It leaves `<name>-arranged.wav` next to each one.
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { shots } from './shots.ts';
import { tallShots, timelineOf } from './timeline.ts';

const run = promisify(execFile);
/** Where each part of the piece is, in seconds, as `music.ts` asks for them. The first beat comes a bit late. */
const late = 0.02;
const verse = { from: 0, to: 14 } as const;
const rise = { from: 14, to: 16 } as const;
const chorus = { from: 16, to: 21.9 } as const;
const bar = 2;
/** The whole chorus with its last blow, and what rings after it. */
const ending = 6;
/** Two bars of the chorus that can be said again. */
const again = 4;
/** Enough for nobody to hear a click, and too short to be heard itself. */
const seam = 0.012;

type Way = 'as it is' | 'through a wall' | 'under the words';
interface Piece {
  readonly from: number;
  readonly seconds: number;
  readonly way?: Way;
}

const filters: Readonly<Record<Way, (seconds: number) => readonly string[]>> = {
  'as it is': () => [],
  'through a wall': (seconds) => [
    'lowpass=f=420',
    'volume=-2dB',
    'afade=t=in:d=0.4',
    `afade=t=out:st=${(seconds - 0.25).toFixed(2)}:d=0.2`,
  ],
  'under the words': () => ['lowpass=f=600', 'volume=-10dB'],
};

/** So many seconds of verse. Each stretch begins on the first beat of a bar: what is on a cut is a blow. */
function versesFor(seconds: number): readonly Piece[] {
  const most = verse.to - verse.from;
  if (seconds <= 0) return [];
  if (seconds > most) return [{ from: verse.from, seconds: most }, ...versesFor(seconds - most)];
  return [{ from: verse.to - Math.ceil(seconds / bar) * bar, seconds }];
}

/** So many seconds of chorus, that says its first two bars again as often as it takes. */
function chorusesFor(seconds: number): readonly Piece[] {
  const most = chorus.to - chorus.from;
  if (seconds <= most) return [{ from: chorus.from, seconds }];
  return [{ from: chorus.from, seconds: again }, ...chorusesFor(seconds - again)];
}

/** Verse, rise and chorus, one after another. */
const withRise = (seconds: number, sung: number): readonly Piece[] => {
  const climbs = rise.to - rise.from;
  return [
    ...versesFor(seconds - sung - climbs),
    { from: rise.from, seconds: climbs },
    ...chorusesFor(sung),
  ];
};

function arrange(isTall: boolean): { pieces: readonly Piece[]; end: number } {
  const { cuts, end } = timelineOf(isTall ? tallShots : shots);
  const at = (name: string) => {
    const found = cuts.find((cut) => cut.name === name)?.at;
    if (found === undefined) throw new Error(`The film has no ${name}`);
    return found;
  };
  const [blow, village, asks, dark] = [at('skim'), at('village'), at('jen'), at('nightfall')];
  const [hidden, farewell] = [at('granary'), at('farewell')];
  const pieces: readonly Piece[] = [
    { from: verse.from, seconds: blow, way: 'through a wall' },
    ...withRise(village - blow, 4),
    ...versesFor(asks - village),
    // The only moment when it goes down: somebody is reading
    { from: verse.from, seconds: dark - asks, way: 'under the words' },
    ...withRise(hidden - dark, 0),
    ...chorusesFor(farewell - hidden),
    // It ends when the piece ends, and nobody has to turn it down
    { from: chorus.from, seconds: end - farewell - ending },
    { from: chorus.from, seconds: ending },
  ];
  return { pieces: pieces.filter(({ seconds }) => seconds > 0.05), end };
}

const isTall = process.argv.includes('--tall');
const { pieces, end } = arrange(isTall);
for (const file of process.argv.slice(2).filter((word) => !word.startsWith('--'))) {
  const parts = pieces.map(({ from, seconds, way = 'as it is' }, index) => {
    const isLast = index === pieces.length - 1;
    const long = seconds + (isLast ? 0 : seam);
    const cut = `atrim=${(late + from).toFixed(3)}:${(late + from + long).toFixed(3)}`;
    const fade = isLast ? [`afade=t=out:st=${(seconds - 0.5).toFixed(2)}:d=0.5`] : [];
    const whole = [cut, 'asetpts=PTS-STARTPTS', ...filters[way](seconds), ...fade];
    return `[0:a]${whole.join(',')},apad=whole_dur=${long.toFixed(3)}[p${index}]`;
  });
  const joined = pieces.slice(1).map((_, index) => {
    const before = index === 0 ? '[p0]' : `[j${index}]`;
    return `${before}[p${index + 1}]acrossfade=d=${seam}:c1=tri:c2=tri[j${index + 1}]`;
  });
  const output = file.replace(/\.\w+$/, `${isTall ? '-tall' : ''}-arranged.wav`);
  const graph = ['-filter_complex', [...parts, ...joined].join(';')];
  const last = ['-map', `[j${pieces.length - 1}]`, '-ar', '48000', '-t', String(end)];
  // eslint-disable-next-line no-await-in-loop -- they are written one after another
  await run('ffmpeg', ['-y', '-v', 'error', '-i', file, ...graph, ...last, output]);
  console.log(
    output,
    pieces.map(({ from, seconds, way }) => `${from}+${seconds}${way ? '*' : ''}`).join(' '),
  );
}
