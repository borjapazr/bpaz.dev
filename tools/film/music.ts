/**
 * Asks for the music of the trailer, with the same grid as its cuts. Nobody here writes it: what is here
 * is what it has to be, stretch by stretch, and three ways of being it to choose from.
 *
 * Usage: node tools/film/music.ts [--plan] [--tall] [road|night|pipes…]
 *
 * It leaves each take in `art/build/film/music`. The one that is chosen goes to
 * `node tools/film/edit.ts --music <file>`. The key is in `.env`: see `tools/sound/elevenlabs.ts`.
 */
import { existsSync } from 'node:fs';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { makeMusic, prices, type Stretch } from '../sound/elevenlabs.ts';
import { shots } from './shots.ts';
import { tallShots, timelineOf } from './timeline.ts';

/** What the three of them have. */
const always = ['120 bpm', 'driving film trailer', 'highly dynamic'];
const never = [
  'bagpipes',
  'folk',

  'out of tune',
  'detuned',
  'dissonant',
  'pitch wobble',
  'lyrics',
  'spoken words',
  'orchestral braams',
  'dubstep',
  'lo-fi',
  'fade in',
];

/** Three films with the same pictures. None of them names anybody: it is a sound, and not a song. */
const ideas = {
  /** Sun, a long road and a guitar that knows where it goes. */
  road: [
    '1980s heartland rock',
    'jangling twelve string guitar',
    'warm analog synth pads',
    'big snare',
  ],
  /** The city from a convertible, with the lights on. */
  night: [
    '1980s electro funk',
    'slap bass',
    'bright synth brass',
    'gated drums',
    'talk box guitar',
  ],
  /** The first one, if it had been written in a village by the Atlantic. */
  pipes: [
    'heartland rock',
    'Galician gaita bagpipe hook',
    'tambourine',
    'overdriven guitars',
    'big drums',
  ],
  /** A dance floor in the middle of a storm, with somebody from here at the pipes. */
  storm: [
    'French electro funk',
    'distorted rubbery bass line',
    'live disco drums with big fills',
    'psychedelic analog synths',
    'dreamy falsetto choir without words',
    'Galician gaita bagpipe hook',
    'loud from the first beat',
  ],
  /** The same dance, by the sea: more pipes and more people singing. */
  tide: [
    'psychedelic disco rock',
    'groovy fuzz bass',
    'tight four on the floor drums',
    'Galician gaita bagpipe lead riff',
    'tambourine',
    'soulful wordless female vocal hook',
    'phaser guitars',
  ],
  /** The storm again, with a tune. Asked only to be in tune, the bagpipe held one note for a minute. */
  foliada: [
    'French electro funk disco',
    'punchy slap bass groove',
    'tight live disco drums with big fills',
    'fast ornamented Galician bagpipe melody, perfectly in tune',
    'analog synth lead doubling the bagpipe melody',
    'concert pitch A440',
    'E minor',
    'clean studio recording',
    'explosive energy',
  ],
  /** A dance floor in a village: who plays the pipes has played them all their life. */
  romaria: [
    'modern Celtic dance rock',
    'driving electric bass',
    'four on the floor drums and pandeireta',
    'fast ornamented Galician bagpipe melody, perfectly in tune',
    'fiddle doubling the bagpipe melody',
    'concert pitch A440',
    'E minor',
    'clean studio recording',
    'explosive energy',
  ],
  /** With nobody at the pipes: a machine that does not stop, a dirty bass and voices that float over it. */
  tempest: [
    'French electro rock',
    'relentless motorik drums',
    'gritty driving bass riff, steady pitch',
    'tight chugging rhythm guitar',
    'clean bright synth lead with a memorable melody',
    'wordless falsetto vocal hook, perfectly in tune',
    'concert pitch A440',
    'B minor, melancholic and euphoric',
    'clean studio mix',
  ],
} as const satisfies Record<string, readonly string[]>;
type Idea = keyof typeof ideas;

interface Part {
  /** The shot in which it begins. */
  readonly from: string;
  readonly text: string;
  readonly styles: readonly string[];
}

/** What happens in the picture, said to whoever plays. */
const parts: readonly Part[] = [
  {
    from: 'opening',
    text: '[Intro] {a filtered bass pulse, alone and close} {it opens little by little and builds} {everything stops for one breath at the very end}',
    styles: ['sparse', 'intimate', 'anticipation', 'no drums'],
  },
  {
    from: 'skim',
    text: '[Main theme] {full band enters at once on the first beat} {a riff that anybody can hum}',
    styles: ['euphoric', 'full band', 'open road', 'huge downbeat'],
  },
  {
    from: 'village',
    text: '[Groove] {the riff goes down, bass and hand claps take over} {playful, with short stops on the bar}',
    styles: ['groovy', 'hand claps', 'syncopated bass'],
  },
  {
    from: 'jen',
    text: '[Break] {drums drop out} {one airy synth and one voice, almost a question}',
    styles: ['breakdown', 'quiet', 'spacious'],
  },
  {
    from: 'nightfall',
    text: '[Build] {synth bass and toms come back in the dark} {it grows every bar}',
    styles: ['night drive', 'pulsing synth bass', 'rising', 'tense'],
  },
  {
    from: 'granary',
    text: '[Final chorus] {everybody, twice as many notes} {the riff an octave higher} {it stops dead on the last beat}',
    styles: ['explosive', 'double time hi hats', 'choir of voices', 'triumphant'],
  },
  {
    from: 'end',
    text: '[Outro] {one big open chord that rings} {the first pulse again, alone} {one last short hit}',
    styles: ['wide', 'sustained chord', 'nostalgic', 'resolved'],
  },
];

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { plan: { type: 'boolean' }, tall: { type: 'boolean' } },
});
const isIdea = (word: string): word is Idea => word in ideas;
const unknown = positionals.filter((word) => !isIdea(word));
if (unknown.length > 0) throw new Error(`Nobody has had the idea of ${unknown.join(', ')}`);
const wanted = positionals.length > 0 ? positionals.filter(isIdea) : (['tempest'] as const);

const { cuts, end } = timelineOf(values.tall ? tallShots : shots);
const startOf = (name: string) => cuts.find((cut) => cut.name === name)?.at;
/** The film for phones has no phones: whoever is not in it leaves their time to the one before. */
const present = parts.flatMap((part) => {
  const at = startOf(part.from);
  return at === undefined ? [] : [{ part, at }];
});
const stretchesOf = (idea: Idea): readonly Stretch[] =>
  present.map(({ part, at }, index) => ({
    text: part.text,
    seconds: (present[index + 1]?.at ?? end) - at,
    // The first one says what the whole of it is, and it is better understood with few words
    styles:
      index === 0
        ? [...ideas[idea], ...always, ...part.styles.slice(0, 1)]
        : [...part.styles, ...ideas[idea]],
    avoid: never,
  }));

console.log(
  `${wanted.length} × ${end} seconds, some $${((wanted.length * end * prices.music) / 60).toFixed(2)}`,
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
  const name = values.tall ? `${idea}-tall` : idea;
  // eslint-disable-next-line no-await-in-loop
  const taken = (await readdir(folder)).filter((file) =>
    new RegExp(`^${name}-\\d+\\.mp3$`).test(file),
  );
  const file = path.join(folder, `${name}-${taken.length + 1}.mp3`);
  // eslint-disable-next-line no-await-in-loop
  await writeFile(file, await makeMusic(stretchesOf(idea)));
  console.log(file);
}
