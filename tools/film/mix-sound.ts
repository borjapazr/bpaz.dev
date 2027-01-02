/**
 * Puts what is heard in each shot over the music, and leaves the whole sound of a film in one file: as loud as what plays
 * on the web, and never at the limit. `edit.ts` and `change-music.ts` put it on as it is.
 *
 * Usage: `mise run film:sound`, for both films. One by one, after `arrange-music.ts`: node tools/film/mix-sound.ts
 * [--tall] [<piece>]. It leaves `<piece>-mixed.wav` in `art/build/film/music`.
 */
import { execFile } from 'node:child_process';
import { readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';

import { z } from 'zod';

import { forEverybody, listen } from '../sound/loudness.ts';
import { type Effect, heardIn } from './effects.ts';
import { shots } from './shots.ts';
import { tallShots, timelineOf } from './timeline.ts';

const run = promisify(execFile);
/** As loud as what plays on the web, in LUFS. */
const loudness = -15;
/** In dBTP. AAC puts some of it back, and after it there has to be one left. */
const ceiling = -2;
const folder = 'art/build/film/music';
const site = 'apps/web/public/sounds';
const ours = 'art/sounds/takes';

const {
  values: { tall: isTall },
  positionals: [piece = 'fiesta-bass', ...others],
} = parseArgs({ allowPositionals: true, options: { tall: { type: 'boolean', default: false } } });
if (others.length > 0) throw new Error(`One piece at a time, and not also ${others.join(', ')}`);
const name = `${piece}${isTall ? '-tall' : ''}`;
const music = path.join(folder, `${name}-arranged.wav`);

const list = z
  .record(z.string(), z.object({ files: z.array(z.string()).nonempty() }))
  .parse(JSON.parse(await readFile(path.join(site, 'list.json'), 'utf8')));
const takes = await readdir(ours);

/** The same file that the map plays. What only the film has is as it came. */
function fileOf({ sound, take = 0 }: Effect): string {
  const files = list[sound]?.files;
  const own = takes.filter((file) => new RegExp(`^${sound}-\\d+\\.mp3$`).test(file)).toSorted();
  const file = files ? files[take % files.length] : own[take];
  if (!file) throw new Error(`Nobody has recorded ${sound}`);
  return path.join(files ? site : ours, file);
}

const { cuts } = timelineOf(isTall ? tallShots : shots);
/** From how loud both of them are, so that what is under the music is under it in every moment of it. */
const placed = await Promise.all(
  heardIn(cuts).map(async (effect) => {
    const { second, seconds, skips = 0, fades = 0.3, under } = effect;
    const file = fileOf(effect);
    const own = [
      `atrim=${String(skips)}:${String(skips + seconds)}`,
      'asetpts=PTS-STARTPTS',
      'afade=t=in:d=0.005',
      `afade=t=out:st=${(seconds - fades).toFixed(3)}:d=${String(fades)}`,
    ].join(',');
    const meanwhile = `[0:a]atrim=${String(second)}:${String(second + Math.max(seconds, 1))}`;
    const [it, band] = await Promise.all([
      listen(['-i', file], `[0:a]${own},apad=whole_dur=1`),
      listen(['-i', music], meanwhile),
    ]);
    const gain = band.loud.whole - under - forEverybody(it);
    return { effect, file, own, gain };
  }),
);

const draft = path.join(folder, `${name}-draft.wav`);
const same = 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo';
const layers = placed.map(
  ({ effect: { second }, own, gain }, index) =>
    `[${String(index + 1)}:a]${own},${same},volume=${gain.toFixed(2)}dB,adelay=${String(Math.round(second * 1000))}:all=1[e${String(index)}]`,
);
const all = placed.map((_, index) => `[e${String(index)}]`).join('');
const together = `[m]${all}amix=inputs=${String(placed.length + 1)}:normalize=0:duration=first[out]`;
const inputs = [music, ...placed.map(({ file }) => file)].flatMap((file) => ['-i', file]);
const ffmpeg = (...words: readonly string[]) =>
  run('ffmpeg', ['-y', '-hide_banner', '-nostats', ...words], { maxBuffer: 2 ** 26 });
await ffmpeg(
  ...inputs,
  '-filter_complex',
  [`[0:a]${same}[m]`, ...layers, together].join(';'),
  ...'-map [out] -c:a pcm_f32le'.split(' '),
  draft,
);

async function heardOf(file: string): Promise<{ whole: number; peak: number }> {
  const { stderr } = await ffmpeg(
    '-i',
    file,
    '-af',
    'ebur128=peak=true:framelog=quiet',
    ...'-f null -'.split(' '),
  );
  const whole = Number(/I:\s+(-?[\d.]+) LUFS/.exec(stderr)?.[1]);
  const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(stderr)?.[1]);
  if (Number.isNaN(whole + peak)) throw new Error(`${file} cannot be heard`);
  return { whole, peak };
}

const to = path.join(folder, `${name}-mixed.wav`);
const limit = (10 ** (ceiling / 20)).toFixed(4);
// What is between two samples is only seen with more of them
const held = `aresample=192000,alimiter=limit=${limit}:attack=2:release=60:level=false,aresample=48000`;
let gain = loudness - (await heardOf(draft)).whole;
let heard = { whole: -Infinity, peak: 0 };
// The limit takes some of it away, so it is asked twice
for (let round = 0; round < 2; round++) {
  /* eslint-disable no-await-in-loop */
  await ffmpeg('-i', draft, '-af', `volume=${gain.toFixed(2)}dB,${held}`, '-c:a', 'pcm_s16le', to);
  heard = await heardOf(to);
  /* eslint-enable no-await-in-loop */
  gain += loudness - heard.whole;
}
await rm(draft);
for (const { effect, gain: own } of placed) {
  console.log(
    `${effect.second.toFixed(2).padStart(6)} s  ${effect.shot} · ${effect.sound}, ${own.toFixed(1)} dB`,
  );
}
console.log(`${to}: ${heard.whole.toFixed(1)} LUFS, ${heard.peak.toFixed(1)} dBTP`);
if (Math.abs(heard.whole - loudness) > 0.5 || heard.peak > ceiling + 0.5) {
  throw new Error('It is not as loud as it has to be');
}
