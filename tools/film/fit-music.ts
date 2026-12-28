/**
 * Puts a piece of music on the cuts of the film. A model plays what it is asked for, but the band enters
 * when it wants. Everything is at 120 beats a minute, so it can be cut by its bars and nobody hears it: the
 * first blow of the band goes on the first cut, it steps back when the phones talk, it stops for a breath
 * before the last part, and it rings at the end.
 *
 * Usage: node tools/film/fit-music.ts [--tall] <file>…     It leaves `<name>-fitted.wav` next to each one.
 */
import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';

import { shots } from './shots.ts';
import { tallShots, timelineOf } from './timeline.ts';

const run = promisify(execFile);
const rate = 8000;
const bar = 2;
/** Enough for nobody to hear a click, and too short to be heard itself. */
const seam = 0.018;

interface Piece {
  readonly from: number;
  readonly seconds: number;
  /** How many decibels louder. */
  readonly louder?: number;
  /** As heard through a wall. */
  readonly isFar?: boolean;
  /** It goes away by itself. */
  readonly fades?: boolean;
}

async function samplesOf(file: string, filter: string): Promise<Float32Array> {
  const { stdout } = await run(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-af', filter, '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'],
    { encoding: 'buffer', maxBuffer: 1e9 },
  );
  return new Float32Array(stdout.buffer, stdout.byteOffset, stdout.length / 4);
}

/** How loud a stretch is, in decibels. */
function loudness(samples: Float32Array, from: number, to: number): number {
  const part = samples.subarray(Math.max(0, Math.round(from * rate)), Math.round(to * rate));
  const power = part.reduce((sum, value) => sum + value * value, 0) / Math.max(1, part.length);
  return 10 * Math.log10(power + 1e-9);
}

/** The second when everybody enters: where it rises most, above all what is low. */
async function blowOf(file: string): Promise<number> {
  const [all, low] = await Promise.all([
    samplesOf(file, 'anull'),
    samplesOf(file, 'lowpass=f=140'),
  ]);
  let [best, most] = [0, -Infinity];
  for (let at = 6; at < 26; at += 0.01) {
    const rises =
      loudness(all, at, at + 0.6) -
      loudness(all, at - 0.6, at) +
      0.5 * (loudness(low, at, at + 0.4) - loudness(low, at - 0.4, at));
    if (rises > most) [best, most] = [at, rises];
  }
  return best;
}

/** The first stretch of bars that is quiet, once the band has entered. Null when it never rests. */
async function restOf(file: string, blow: number): Promise<number | null> {
  const all = await samplesOf(file, 'anull');
  for (let index = 6; blow + (index + 2) * bar < all.length / rate - 12; index++) {
    const from = blow + index * bar;
    if (loudness(all, from, from + bar) < loudness(all, blow, blow + 8) - 7) return index;
  }
  return null;
}

/** The bar where the loudest stretch of so many seconds begins: that is the chorus, wherever they played it. */
async function chorusOf(file: string, blow: number, seconds: number): Promise<number> {
  const all = await samplesOf(file, 'anull');
  const last = Math.floor((all.length / rate - blow - seconds) / bar);
  let [best, most] = [0, -Infinity];
  // The later ones have more in them: of two that are as loud, the last
  for (let index = 2; index <= last; index++) {
    const from = blow + index * bar;
    // It has to begin with a blow, and not with the breath that some take before it
    if (loudness(all, from, from + bar) < loudness(all, from, from + seconds) - 1.5) continue;
    const loud = loudness(all, from, from + seconds) + index * 0.12;
    if (loud > most) [best, most] = [index, loud];
  }
  return best;
}

/** So many seconds of bars, from one of them, going back when they run out. */
function barsFrom(blow: number, first: number, seconds: number, last: number): Piece[] {
  const most = (last - first) * bar;
  if (seconds <= most) return [{ from: blow + first * bar, seconds }];
  const again = Math.max(first, last - Math.ceil((seconds - most) / bar));
  return [
    { from: blow + first * bar, seconds: most },
    ...barsFrom(blow, again, seconds - most, last),
  ];
}

async function fit(file: string, isTall: boolean): Promise<string> {
  const { cuts, end } = timelineOf(isTall ? tallShots : shots);
  const startOf = (name: string) => cuts.find((cut) => cut.name === name)?.at;
  const blow = await blowOf(file);
  const quiet = await restOf(file, blow);
  const first = startOf('skim') ?? startOf('hello') ?? 0;
  const dark = startOf('nightfall') ?? startOf('lp45') ?? end;
  const phones = startOf('jen') ?? dark;
  const chorus = startOf('granary') ?? end;
  const ring = startOf('end') ?? end;
  const him = startOf('him') ?? end;
  const peak = await chorusOf(file, blow, ring - chorus);
  // Before it changes there are bars enough to go on as long as it takes
  const lively = Math.max(6, quiet ?? Math.min(20, peak + 4));
  // A guitar on its own has to be heard too, on the speaker of a phone
  const alone = loudness(await samplesOf(file, 'anull'), Math.max(0, blow - first), blow - 1);
  const louder = Math.min(20, Math.max(0, -27 - alone));
  const afterwards = blow + peak * bar + ring - chorus;
  const isShort = afterwards + him - ring > (await samplesOf(file, 'anull')).length / rate - 1;
  const pieces: Piece[] = [
    // If they were all playing from the start, they are heard through a wall until the country is there
    { from: Math.max(0, blow - first), seconds: Math.min(first, blow), louder, isFar: alone > -20 },
    ...barsFrom(blow, 0, phones - first, lively),
    // Somebody asks
    ...(dark > phones
      ? [
          quiet === null
            ? { from: blow + 4 * bar, seconds: dark - phones, isFar: true }
            : { from: blow + quiet * bar, seconds: dark - phones },
        ]
      : []),
    ...barsFrom(blow, 1, chorus - dark - bar, lively),
    // A breath before everybody comes back
    { from: blow + (quiet === null ? 5 : quiet + 1) * bar, seconds: bar, isFar: quiet === null },
    { from: blow + peak * bar, seconds: ring - chorus },
    // It rings, and at the end there is one blow more
    // If the piece is over by then, the party goes on far away while the country is seen from the sea
    isShort
      ? { from: blow + 4 * bar, seconds: him - ring, isFar: true, fades: true }
      : { from: afterwards, seconds: him - ring, fades: true },
    { from: blow, seconds: end - him, fades: true },
  ].filter(({ seconds }) => seconds > 0.05);
  console.log(
    `${path.basename(file)}: ${blow.toFixed(2)} s, rests at bar ${String(quiet)}, chorus at bar ${String(peak)}`,
  );

  const parts = pieces.map(({ from, seconds, isFar, fades, louder: more = 0 }, index) => {
    const isLast = index === pieces.length - 1;
    const filters = [
      `atrim=${from.toFixed(3)}:${(from + seconds + (isLast ? 0 : seam)).toFixed(3)}`,
      'asetpts=PTS-STARTPTS',
      `apad=whole_dur=${(seconds + (isLast ? 0 : seam)).toFixed(3)}`,
      ...(more > 0 ? [`volume=${more.toFixed(1)}dB`, 'alimiter=limit=0.5'] : []),
      ...(isFar ? ['lowpass=f=420', 'volume=-5dB'] : []),
      ...(fades
        ? [`afade=t=out:st=${(seconds * 0.45).toFixed(2)}:d=${(seconds * 0.55).toFixed(2)}`]
        : []),
    ];
    return `[0:a]${filters.join(',')}[p${index}]`;
  });
  const joined = pieces.slice(1).map((_, index) => {
    const before = index === 0 ? '[p0]' : `[j${index}]`;
    return `${before}[p${index + 1}]acrossfade=d=${seam}:c1=tri:c2=tri[j${index + 1}]`;
  });
  const output = file.replace(/\.\w+$/, `${isTall ? '-tall' : ''}-fitted.wav`);
  const all = [...parts, ...joined].join(';');
  const last = `[j${pieces.length - 1}]`;
  await run(
    'ffmpeg',
    `-y -v error -i ${file} -filter_complex ${all} -map ${last} -ar 48000 -t ${end} ${output}`.split(
      ' ',
    ),
  );
  return output;
}

const isTall = process.argv.includes('--tall');
const files = process.argv.slice(2).filter((word) => !word.startsWith('--'));
for (const file of files) {
  // eslint-disable-next-line no-await-in-loop -- they are written one after another
  console.log(await fit(file, isTall));
}
