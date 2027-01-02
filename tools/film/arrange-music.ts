/**
 * Puts the piece of music on the film, by whole bars. It is heard far away while the page is drawn and the country is
 * built, and its chorus falls on the first cut. It goes under the words when somebody asks, a roll of the drum
 * brings the night, and the finale is for what nobody announces and for the end.
 *
 * Usage: `mise run film:sound`, for both films. With another piece: node tools/film/arrange-music.ts [--tall] [<file>]…
 * It leaves `<name>-arranged.wav` in `art/build/film/music`.
 */
import { execFile } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';

import { partOf } from './piece.ts';
import { shots } from './shots.ts';
import { tallShots, timelineOf } from './timeline.ts';

const run = promisify(execFile);
/** The first beat comes a bit late in the file, in seconds. */
const late = 0.012;
/** Enough for nobody to hear a click, and too short to be heard itself. */
const seam = 0.014;
/** What its last chord takes to go. */
const rings = 1.2;
/** The roll of the drum is the last bar of the build, in seconds. */
const roll = 2;
/** How far the band is while there is so much to see, in decibels. What comes after is bigger because of it. */
const aside = -1.5;

type Way = 'from far away' | 'under the words' | 'nearer and nearer';
interface Piece {
  readonly from: number;
  readonly seconds: number;
  readonly way?: Way;
}

/** Each one takes `[a]` and leaves `[b]`, that are the names of what comes in and what goes out. */
const ways: Readonly<Record<Way, (a: string, b: string) => string>> = {
  // Through a wall, and in five seconds there is no wall any more
  'from far away': (a, b) =>
    [
      `${a}volume='0.42+0.58*pow(min(1,t/9),1.5)':eval=frame,asplit=2[near][wall]`,
      `[wall]lowpass=f=1500:p=2,treble=g=7:f=700,volume='clip(1-(t-2)/5,0,1)':eval=frame[behind]`,
      `[near]volume='clip((t-2)/5,0,1)':eval=frame[here]`,
      `[behind][here]amix=inputs=2:normalize=0${b}`,
    ].join(';'),
  'under the words': (a, b) => `${a}volume=-1.5dB${b}`,
  'nearer and nearer': (a, b) =>
    `${a}volume='0.45+0.55*pow(min(1,t/${String(roll)}),1.5)':eval=frame${b}`,
};

interface Arrangement {
  readonly pieces: readonly Piece[];
  readonly end: number;
  /** From when to when the band steps aside. */
  readonly meanwhile: readonly [from: number, to: number];
}

function arrange(isTall: boolean): Arrangement {
  const { cuts, end } = timelineOf(isTall ? tallShots : shots);
  const at = (name: string) => {
    const found = cuts.find((cut) => cut.name === name)?.at;
    if (found === undefined) throw new Error(`The film has no ${name}`);
    return found;
  };
  const [blow, village, asks, dark] = [at('skim'), at('village'), at('jen'), at('nightfall')];
  const hidden = at('granary');
  const [verse, quiet, build, chorus, finale] = [
    partOf('verse'),
    partOf('quiet'),
    partOf('build'),
    partOf('chorus'),
    partOf('finale'),
  ];
  const pieces: readonly Piece[] = [
    { from: chorus.from - blow, seconds: village, way: 'from far away' },
    { from: verse.to - (asks - village), seconds: asks - village },
    // The only moment when it goes down: somebody is reading
    { from: quiet.from, seconds: dark - asks - roll, way: 'under the words' },
    { from: build.to - roll, seconds: roll, way: 'nearer and nearer' },
    { from: verse.from, seconds: hidden - dark },
    // It ends when the piece ends, and nobody has to turn it down
    { from: finale.to - (end - hidden), seconds: end - hidden },
  ];
  return { pieces, end, meanwhile: [blow, hidden] };
}

const {
  values: { tall: isTall },
  positionals: files,
} = parseArgs({ allowPositionals: true, options: { tall: { type: 'boolean', default: false } } });
const { pieces, end, meanwhile } = arrange(isTall);
const folder = 'art/build/film/music';
await mkdir(folder, { recursive: true });
for (const file of files.length > 0 ? files : ['art/build/film/music/fiesta-bass.wav']) {
  const parts = pieces.map(({ from, seconds, way }, index) => {
    const isLast = index === pieces.length - 1;
    const long = seconds + (isLast ? 0 : seam);
    const cut = `[0:a]atrim=${(late + from).toFixed(3)}:${(late + from + long).toFixed(3)},asetpts=PTS-STARTPTS`;
    const whole = `apad=whole_dur=${long.toFixed(3)}[p${index}]`;
    if (!way) return `${cut},${whole}`;
    return `${cut}[a${index}];${ways[way](`[a${index}]`, `[b${index}]`)};[b${index}]${whole}`;
  });
  const joined = pieces.slice(1).map((_, index) => {
    const before = index === 0 ? '[p0]' : `[j${index}]`;
    return `${before}[p${index + 1}]acrossfade=d=${seam}:c1=tri:c2=tri[j${index + 1}]`;
  });
  const steps = `volume=${aside}dB:enable='between(t,${meanwhile.join(',')})'`;
  const goes = `[j${pieces.length - 1}]${steps},afade=t=out:st=${(end - rings).toFixed(2)}:d=${rings},aresample=48000[out]`;
  const to = path.join(folder, `${path.parse(file).name}${isTall ? '-tall' : ''}-arranged.wav`);
  const filter = [...parts, ...joined, goes].join(';');
  const options = ['-filter_complex', filter, '-map', '[out]', '-t', String(end)];
  // eslint-disable-next-line no-await-in-loop
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, ...options, to]);
  console.log(`${to}: ${String(end)} seconds, in ${String(pieces.length)} pieces`);
}
