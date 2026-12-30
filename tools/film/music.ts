/**
 * Asks for the music of the trailer: a minute with its band. Nobody here writes it, and what is here is what it has to be.
 * Its tune is the one of `art/music/fiesta-seed.mp3`, twenty-two seconds that were chosen among three: it goes on from
 * them. `arrange-music.ts` puts it on the film.
 *
 * Usage: node tools/film/music.ts [--plan] [--takes 3]
 *
 * It leaves each take in `art/build/film/music`. The key is in `.env`: see `tools/sound/elevenlabs.ts`.
 */
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { bringMusic, makeMusic, prices, type Stretch } from '../sound/elevenlabs.ts';
import { type PartName, parts } from './piece.ts';

const root = path.join(import.meta.dirname, '../..');
const seed = path.join(root, 'art/music/fiesta-seed.mp3');

/** A village fiesta that plays punk. It names nobody: it is a sound, and not a song. */
const band = [
  'Celtic punk rock',
  'real live rock band in a big room',
  'deep punchy bass guitar that drives everything',
  'fast live drums with big toms',
  'overdriven electric guitars',
  'Galician gaita bagpipe and tin whistle playing the festive tune in unison, perfectly in tune, A440',
  'rowdy village fiesta, joyful',
  'D major',
  '120 BPM',
  'huge punchy mix with a fat low end',
  'great production quality',
];
const never = [
  'chiptune',
  'video game',
  'synthesizer',
  'lyrics',
  'solo singer',
  'slow',
  'ambient',
  'fade in',
  'out of tune',
  'thin sound',
];

/** `like` is the stretch of the seed that it takes after, in seconds. */
const wishes: Readonly<Record<PartName, Omit<Stretch, 'seconds'>>> = {
  intro: {
    text: '[Intro] {very sparse, far away in a village street: only one lone gaita that begins the tune, hand claps and one tambourine, no band at all} {tom roll in the last bar}',
    styles: [
      'solo Galician gaita bagpipe far away',
      'hand claps',
      'tambourine',
      'outdoors, distant, quiet',
      'D major',
      '120 BPM',
    ],
    avoid: ['full band', 'electric guitar', 'bass guitar', 'drum kit', 'synthesizer', 'loud'],
    like: { from: 0, to: 8, strength: 'low' },
  },
  verse: {
    text: '[Verse] {on the first beat the whole band crashes in} {the bass gallops under the gaita and never stops}',
    styles: ['full band', 'relentless groove', ...band],
    avoid: never,
    like: { from: 0, to: 14, strength: 'high' },
  },
  quiet: {
    text: '[Break] {the band drops out: only the bass guitar, hand claps and a muted guitar keep the pulse, quietly}',
    styles: ['stripped down', 'quiet', 'bass guitar and hand claps only', 'D major', '120 BPM'],
    avoid: [...never, 'bagpipe', 'loud drums'],
    follows: 'medium',
  },
  build: {
    text: '[Build] {everybody comes back and climbs, snare roll and gang shouts in the last two bars}',
    styles: ['rising', 'snare roll', 'gang vocals hey', ...band],
    avoid: never,
    like: { from: 8, to: 16, strength: 'high' },
  },
  chorus: {
    text: '[Chorus] {the biggest moment: gaita and gang shouts answer each other}',
    styles: ['euphoric', 'gang vocals hey', 'twice as big', ...band],
    avoid: never,
    like: { from: 16, to: 21.9, strength: 'high' },
  },
  finale: {
    text: '[Finale] {the tune once more with everything, and one last hit of the whole band that rings}',
    styles: ['grand finale', 'final hit', ...band],
    avoid: never,
    like: { from: 16, to: 21.9, strength: 'high' },
  },
};
const stretches: readonly Stretch[] = parts.map(({ name, from, to }) => ({
  ...wishes[name],
  seconds: to - from,
}));

const { values } = parseArgs({
  options: { plan: { type: 'boolean' }, takes: { type: 'string', default: '3' } },
});
const takes = Number(values.takes);
const whole = parts.at(-1)?.to ?? 0;
console.log(
  `${takes} × ${whole} seconds, some ${Math.round(takes * whole * prices.music)} credits`,
);
if (values.plan) {
  for (const { text, seconds, styles } of stretches) {
    console.log(`  ${String(seconds).padStart(4)} s  ${text}\n          ${styles.join(', ')}`);
  }
  process.exit(0);
}

if (existsSync(path.join(root, '.env'))) process.loadEnvFile(path.join(root, '.env'));
const folder = path.join(root, 'art/build/film/music');
await mkdir(folder, { recursive: true });
const song = await bringMusic(await readFile(seed));
for (let take = 0; take < takes; take++) {
  // One after another: they do not let many at once
  /* eslint-disable no-await-in-loop */
  const taken = (await readdir(folder)).filter((file) => /^fiesta-\d+\.mp3$/.test(file)).length;
  const file = path.join(folder, `fiesta-${taken + 1}.mp3`);
  await writeFile(file, await makeMusic(stretches, song));
  /* eslint-enable no-await-in-loop */
  console.log(file);
}
