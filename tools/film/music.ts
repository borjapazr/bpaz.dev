/**
 * Asks for the music of the trailer: a verse, a rise and a chorus of twenty-two seconds. Nobody here writes
 * it: what is here is what it has to be, and several ways of being it to choose from. `arrange-music.ts` makes
 * the minute of the film out of it.
 *
 * Usage: node tools/film/music.ts [--plan] [fiesta|neon|drive…]
 *
 * It leaves each take in `art/build/film/music`. The key is in `.env`: see `tools/sound/elevenlabs.ts`.
 */
import { existsSync } from 'node:fs';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { makeMusic, prices, type Stretch } from '../sound/elevenlabs.ts';

const never = [
  'dark',
  'industrial',
  'techno',
  'gloomy',
  'ambient',
  'slow',
  'spoken words',
  'out of tune',
  'detuned',
  'dissonant',
  'droning single note',
  'fade in',
];

/** Everything is at 120 beats a minute, as the cuts of the film. None names anybody: it is a sound, not a song. */
const ideas = {
  /** A village fiesta that plays punk. It is the one that is heard, with the bass that `add-bass.py` puts under it. */
  fiesta: [
    'Celtic punk rock party meets disco',
    'fast punchy live drums with tambourine and hand claps',
    'driving fuzzy bass',
    'overdriven punk guitars',
    'Galician gaita bagpipe and tin whistle playing a festive melody in unison, perfectly in tune',
    'concert pitch A440',
    'gang vocals "hey!"',
    'rowdy village fiesta, joyful',
    '120 bpm',
    'bright punchy mix',
  ],
  /** Neon, palm trees and a lot of cheek. */
  neon: [
    'retro 1980s electro funk meets indie dance',
    'tight disco drums with hand claps and cowbell',
    'bouncy slap bass',
    'funky rhythm guitar',
    'brassy synth stabs',
    'falsetto and soulful female voices answering each other',
    'neon and palm trees',
    'cheeky, fresh, irresistible',
    '120 bpm',
    'bright punchy mix',
  ],
  /** A convertible by the sea, and a machine that never lets go. */
  drive: [
    'neo-psychedelic disco rock with French touch',
    'motorik four on the floor drums that never let go',
    'chugging palm muted electric guitar',
    'playful rubbery bass line',
    'shimmering bright retro synths',
    'dreamy male falsetto hook',
    'sunny convertible by the sea',
    'fresh, cheeky, euphoric',
    '120 bpm',
    'warm punchy analog mix',
  ],
} as const satisfies Record<string, readonly string[]>;
type Idea = keyof typeof ideas;

/** What everybody waits for, in each one. */
const hooks: Readonly<Record<Idea, string>> = {
  fiesta: '{gaita and gang shouts answer each other} {bigger, over the same groove}',
  neon: '{a vocal hook without words that anybody can sing after hearing it once, "ooh ooh"} {synths open wide over the same groove}',
  drive:
    '{a vocal hook without words that anybody can sing after hearing it once, "ooh ooh"} {synths open wide over the same groove}',
};

/** `arrange-music.ts` knows where each one is. The rise comes by itself, at the end of the verse. */
const partsOf = (idea: Idea) => [
  {
    text: '[Verse] {full band from the very first beat} {the bass and the guitar lock together} {it never stops}',
    seconds: 10,
    styles: ['full band', 'groovy'],
  },
  {
    text: `[Chorus] ${hooks[idea]}`,
    seconds: 12,
    styles: ['euphoric', 'bigger', 'full band'],
  },
];
const whole = 22;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { plan: { type: 'boolean' } },
});
const isIdea = (word: string): word is Idea => word in ideas;
const unknown = positionals.filter((word) => !isIdea(word));
if (unknown.length > 0) throw new Error(`Nobody has had the idea of ${unknown.join(', ')}`);
const wanted = positionals.length > 0 ? positionals.filter(isIdea) : (['fiesta'] as const);

const stretchesOf = (idea: Idea): readonly Stretch[] =>
  partsOf(idea).map(({ text, seconds, styles }) => ({
    text,
    seconds,
    styles: [...styles, ...ideas[idea]],
    avoid: never,
  }));
console.log(
  `${wanted.length} × ${whole} seconds, some $${((wanted.length * whole * prices.music) / 60).toFixed(2)}`,
);
if (values.plan) {
  for (const idea of wanted) {
    console.log(`\n${idea}`);
    for (const { text, seconds, styles } of stretchesOf(idea)) {
      console.log(`  ${String(seconds).padStart(4)} s  ${text}\n          ${styles.join(', ')}`);
    }
  }
  process.exit(0);
}

const root = path.join(import.meta.dirname, '../..');
if (existsSync(path.join(root, '.env'))) process.loadEnvFile(path.join(root, '.env'));
const folder = path.join(root, 'art/build/film/music');
await mkdir(folder, { recursive: true });
for (const idea of wanted) {
  // eslint-disable-next-line no-await-in-loop
  const taken = (await readdir(folder)).filter((file) =>
    new RegExp(`^${idea}-\\d+\\.mp3$`).test(file),
  );
  const file = path.join(folder, `${idea}-${taken.length + 1}.mp3`);
  // eslint-disable-next-line no-await-in-loop
  await writeFile(file, await makeMusic(stretchesOf(idea)));
  console.log(file);
}
