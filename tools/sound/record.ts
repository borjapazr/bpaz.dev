/**
 * Asks for the sounds of the map and leaves them ready for the website.
 *
 * Usage: node tools/sound/record.ts [--plan] [--again] [--tries 4] [--ready] [ids…]
 *
 * `--plan` only says what would be asked for and what it would cost. `--again` asks for another take of
 * something that is already there. `--tries` asks for several of the same and nobody hears them: they wait in
 * `art/build/sounds` until one is chosen and moved to `art/sounds/takes`. What is in there is what is heard:
 * several takes of a sound are several ways of saying it, and of a piece of music there is one. `--ready` asks for
 * nothing: it only leaves ready what there is.
 *
 * What the website plays goes to `apps/web/public/sounds`. The takes, as they came, are in the repository too: with
 * them everything can be made ready again, with another loudness or in another format, and nothing is paid for twice.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';

import { z } from 'zod';

import { makeEffect, makeMusic, prices } from './elevenlabs.ts';
import { forEverybody, type Heard, listen } from './loudness.ts';
import { ambiences, effects, ingredients, type Order, scores } from './orders.ts';

const run = promisify(execFile);
const root = path.join(import.meta.dirname, '../..');
const shelf = path.join(root, 'apps/web/public/sounds');
const takes = path.join(root, 'art/sounds/takes');
/** What is on its way, and what waits to be chosen. */
const workshop = path.join(root, 'art/build/sounds');

const listSchema = z.record(z.string(), z.object({ files: z.array(z.string()), gain: z.number() }));
type List = z.infer<typeof listSchema>;
/** What the website plays now. */
const published: List = listSchema.parse(
  JSON.parse(await readFile(path.join(shelf, 'list.json'), 'utf8')),
);

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    plan: { type: 'boolean' },
    again: { type: 'boolean' },
    tries: { type: 'string' },
    ready: { type: 'boolean' },
  },
});
const tries = Number(values.tries ?? 0);
/** Where what comes is left. */
const tray = tries > 0 ? workshop : takes;

interface Job {
  readonly id: string;
  readonly order: Order;
  readonly isLoop: boolean;
}
/** What the website plays. */
const heard: readonly Job[] = [
  ...Object.entries(ambiences).map(([id, order]) => ({ id, order, isLoop: true })),
  ...Object.entries(effects).map(([id, order]) => ({ id, order, isLoop: false })),
  ...Object.entries(scores).map(([id, order]) => ({ id, order, isLoop: false })),
];
const all: readonly Job[] = [
  ...heard,
  ...Object.entries(ingredients).map(([id, order]) => ({ id, order, isLoop: false })),
];
const unknown = positionals.filter((id) => !all.some((job) => job.id === id));
if (unknown.length > 0) throw new Error(`Nobody has heard of ${unknown.join(', ')}`);
const jobs = positionals.length > 0 ? all.filter(({ id }) => positionals.includes(id)) : all;

const recorded = async (id: string, folder = takes) =>
  existsSync(folder)
    ? (await readdir(folder))
        .filter((name) => new RegExp(`^${id}-\\d+\\.mp3$`).test(name))
        .toSorted()
    : [];

/** How many are missing. The rest of the takes are not thrown away: they are another way of saying it. */
async function missingOf({ id, order }: Job): Promise<number> {
  if (values.ready) return 0;
  if (tries > 0) return tries;
  const takesHere = await recorded(id);
  const { length } = takesHere.length > 0 ? takesHere : (published[id]?.files ?? []);
  return Math.max(0, (order.takes ?? 1) - length) + (values.again ? 1 : 0);
}

const missing = await Promise.all(jobs.map(async (job) => ({ job, count: await missingOf(job) })));
const seconds = missing.reduce((sum, { job, count }) => sum + job.order.seconds * count, 0);
const credits = missing.reduce(
  (sum, { job: { order }, count }) =>
    sum + order.seconds * count * (order.music ? prices.music : prices.effect),
  0,
);
const requests = missing.reduce((sum, { count }) => sum + count, 0);
console.log(
  `${requests} to ask for: ${(seconds / 60).toFixed(1)} minutes, some ${Math.round(credits)} credits`,
);
if (values.plan) {
  for (const { job, count } of missing) {
    if (count > 0)
      console.log(`\n${job.id} ×${count}, ${job.order.seconds.toFixed(1)} s\n  ${job.order.text}`);
  }
  process.exit(0);
}

// `.env` is not read before: whoever only wants to see the plan does not need a key
if (requests > 0 && existsSync(path.join(root, '.env'))) {
  process.loadEnvFile(path.join(root, '.env'));
}
for (const folder of [tray, workshop]) await mkdir(folder, { recursive: true });
for (const { job, count } of missing) {
  for (let take = 0; take < count; take++) {
    // eslint-disable-next-line no-await-in-loop
    const sound = await (job.order.music
      ? makeMusic(job.order.music)
      : makeEffect({ ...job.order, isLoop: job.isLoop }));
    // eslint-disable-next-line no-await-in-loop
    const numbers = (await recorded(job.id, tray)).map((name) =>
      Number(/-(\d+)\.mp3$/.exec(name)?.[1] ?? 0),
    );
    const name = `${job.id}-${Math.max(0, ...numbers) + 1}.mp3`;
    // eslint-disable-next-line no-await-in-loop
    await writeFile(path.join(tray, name), sound);
    console.log(name);
  }
}
if (tries > 0) process.exit(0);

/** Its name says what is in it, so whoever has kept it never plays an old one. */
async function publish(draft: string, take: string): Promise<string> {
  const hash = createHash('sha256')
    .update(await readFile(draft))
    .digest('hex')
    .slice(0, 8);
  // The browser and the server only know names in lower case
  const name = `${take.toLowerCase()}.${hash}.webm`;
  await copyFile(draft, path.join(shelf, name));
  await rm(draft);
  return name;
}

interface Shape {
  /** Two for a place and for music, and one for what happens at a point of the map. */
  readonly ears: 'mono' | 'stereo';
  /**
   * What travels each second. It is Opus: with a bit more than half of what an MP3 weighs, each band of the ear stays as
   * near to what came out of the model. Below these numbers it changes its way of working, and rain is something that boils.
   */
  readonly weight: string;
  /** A place and a piece of music are as loud as all of them, and a blow as its blow. */
  readonly loudnessOf: (heard: Heard) => number;
}
const wholeOf = ({ loud }: Heard) => loud.whole;
const shapeOf = ({ isLoop, order }: Job): Shape => {
  if (order.music) return { ears: 'stereo', weight: '80k', loudnessOf: wholeOf };
  if (isLoop) return { ears: 'stereo', weight: '64k', loudnessOf: wholeOf };
  return { ears: 'mono', weight: '56k', loudnessOf: forEverybody };
};

/** How much less a phone may give of a blow, in decibels, before nobody knows what it was. */
const mostLost = 6;
/**
 * What is all bass is silence on a phone. What an ear needs to guess a low note is the ones that come over it, so they
 * are drawn from the blow itself, as a small drum does, and put behind it.
 */
async function withItsKnock(
  made: string,
  { loud, onAPhone }: Heard,
  hear: (made: string) => Promise<Heard>,
): Promise<string> {
  if (onAPhone.blow >= loud.blow - mostLost) return made;
  const over = 'highpass=f=320,highpass=f=320,lowpass=f=2600';
  const knock = `lowpass=f=300,volume=${(-loud.blow).toFixed(2)}dB,asoftclip=type=tanh:oversample=4,${over}`;
  const alone = await hear(`${made},${knock}`);
  const level = loud.blow - mostLost - alone.loud.blow;
  return `${made},asplit[blow][low];[low]${knock},volume=${level.toFixed(2)}dB[knock];[blow][knock]amix=inputs=2:normalize=0`;
}

/** Nobody hears less than this, in decibels. */
const same = 0.4;

/**
 * As loud as it has to be, with nothing before it, and as light as a picture. The knob turns once for all of it: what
 * begins far away has to stay far away. It is measured with the ears that it is going to have: joining two of them takes
 * up to five decibels away, and for a time half of the blows were softer than what had been asked for.
 */
async function prepare(file: string, job: Job): Promise<string> {
  const { mix, cut, touch, loudness, isDeep = false } = job.order;
  const { ears, weight, loudnessOf } = shapeOf(job);
  const others = await Promise.all(
    (mix?.with ?? []).map(async (id) => (await recorded(id))[0] ?? id),
  );
  const inputs = [file, ...others].flatMap((name) => ['-i', name]);
  const hear = async (what: string) => listen(inputs, what, takes);
  const trimmed = job.isLoop ? [] : ['silenceremove=start_periods=1:start_threshold=-50dB'];
  const alone = `[0:a]${[...trimmed, cut ?? 'anull', 'anull'].join(',')}[out]`;
  const plain = `${mix?.filter ?? alone};[out]${touch ?? 'anull'},aformat=channel_layouts=${ears}`;
  const made = isDeep ? await withItsKnock(plain, await hear(plain), hear) : plain;
  const loud = loudnessOf(await hear(made));
  // A blow of half a second can still be measured, and a silence cannot
  if (!(loud > -60)) throw new Error(`${file}: there is nothing to be heard in it`);
  const louder = (by: number) => `${made},volume=${by.toFixed(2)}dB,alimiter=limit=0.9:level=false`;
  // The limiter keeps something for itself, and then it is asked for a bit more
  let knob = loudness - loud;
  const short = loudness - loudnessOf(await hear(louder(knob)));
  if (short > same) knob += short;
  const take = file.replace('.mp3', '');
  const draft = path.join(workshop, `${take}.draft.webm`);
  // Three moments in each parcel: the box of each one weighed as much as a tenth of the sound. And nothing of today in it
  const written =
    `-map [end] -c:a libopus -b:a ${weight} -frame_duration 60 -map_metadata -1 -fflags +bitexact -flags:a +bitexact`.split(
      ' ',
    );
  await run(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      ...inputs,
      '-filter_complex',
      `${louder(knob)}[end]`,
      ...written,
      draft,
    ],
    { cwd: takes },
  );
  return publish(draft, take);
}

const ready = new Map<string, readonly string[]>();
const queue = [...heard];
/** Six at once: each one is a program that uses a core. */
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const files: string[] = [];
      // eslint-disable-next-line no-await-in-loop
      for (const take of await recorded(job.id)) files.push(await prepare(take, job));
      ready.set(job.id, files);
    }
  }),
);
const list: List = {};
for (const { id } of heard) {
  const files = ready.get(id) ?? [];
  // Without its takes on this computer, what is published stays as it is
  const before = published[id];
  if (files.length > 0) list[id] = { files: [...files], gain: 1 };
  else if (before) list[id] = before;
}
const used = new Set(Object.values(list).flatMap(({ files }) => files));
for (const name of await readdir(shelf)) {
  // eslint-disable-next-line no-await-in-loop
  if (/\.(?:mp3|webm)$/.test(name) && !used.has(name)) await rm(path.join(shelf, name));
}
await writeFile(path.join(shelf, 'list.json'), `${JSON.stringify(list, null, 2)}\n`);
console.log(`${Object.keys(list).length} of ${heard.length} sounds are recorded`);
