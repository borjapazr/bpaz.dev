/**
 * Asks for the sounds of the map and leaves them ready for the website.
 *
 * Usage: node tools/sound/record.ts [--plan] [--again] [--tries 4] [--ready] [ids…]
 *
 * `--plan` only says what would be asked for and what it would cost. `--again` asks for another take of
 * something that is already there. `--tries` asks for several of the same and nobody hears them: they wait in
 * `.private/sounds/tries` until one is chosen and moved to `.private/sounds/takes`. What is in there is what is heard:
 * several takes of a sound are several ways of saying it, and of a piece of music there is one. `--ready` asks for
 * nothing: it only leaves ready what there is.
 *
 * What the website plays goes to `apps/web/public/sounds`, in the repository. The takes, as they came, stay on the
 * computer of who asked for them. On another one nothing is asked for again: what is already there counts.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';

import { z } from 'zod';

import { makeEffect, makeMusic, prices } from './elevenlabs.ts';
import { ambiences, effects, ingredients, type Order, scores } from './orders.ts';

const run = promisify(execFile);
const root = path.join(import.meta.dirname, '../..');
const shelf = path.join(root, 'apps/web/public/sounds');
const workshop = path.join(root, '.private/sounds');
const takes = path.join(workshop, 'takes');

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
const tray = tries > 0 ? path.join(workshop, 'tries') : takes;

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
await mkdir(tray, { recursive: true });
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
  const name = `${take.toLowerCase()}.${hash}.mp3`;
  await copyFile(draft, path.join(shelf, name));
  await rm(draft);
  return name;
}

/** Two ears for a place and for music, and one for what happens at a point of the map. */
const shapeOf = ({ isLoop, order }: Job): readonly [ears: string, weight: string] => {
  if (order.music) return ['2', '128k'];
  return isLoop ? ['2', '96k'] : ['1', '80k'];
};

/**
 * As loud as it has to be, with nothing before it, and as light as a picture. The knob turns once for all of it: what
 * begins far away has to stay far away.
 */
async function prepare(file: string, job: Job): Promise<string> {
  const { mix, cut, touch, loudness } = job.order;
  const others = await Promise.all(
    (mix?.with ?? []).map(async (id) => (await recorded(id))[0] ?? id),
  );
  const inputs = [file, ...others].flatMap((name) => ['-i', name]);
  const trimmed = job.isLoop ? [] : ['silenceremove=start_periods=1:start_threshold=-50dB'];
  const alone = `[0:a]${[...trimmed, cut ?? 'anull', 'anull'].join(',')}[out]`;
  const made = `${mix?.filter ?? alone};[out]${touch ?? 'anull'}[made]`;
  const listen = ['-filter_complex', `${made};[made]ebur128=framelog=quiet[heard]`];
  const { stderr } = await run(
    'ffmpeg',
    ['-hide_banner', ...inputs, ...listen, '-map', '[heard]', '-f', 'null', '-'],
    { cwd: takes },
  );
  const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(stderr)?.[1] ?? Number.NaN);
  // A blow of half a second can still be measured, and a silence cannot
  if (!(loud > -60)) throw new Error(`${file}: there is nothing to be heard in it`);
  const knob = `volume=${(loudness - loud).toFixed(2)}dB,alimiter=limit=0.7:level=false`;
  const [ears, weight] = shapeOf(job);
  const take = file.replace('.mp3', '');
  const draft = path.join(workshop, `${take}.draft.mp3`);
  const louder = ['-filter_complex', `${made};[made]${knob}[end]`];
  const written = `-map [end] -ar 44100 -ac ${ears} -b:a ${weight} -map_metadata -1`.split(' ');
  await run('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, ...louder, ...written, draft], {
    cwd: takes,
  });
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
  if (name.endsWith('.mp3') && !used.has(name)) await rm(path.join(shelf, name));
}
await writeFile(path.join(shelf, 'list.json'), `${JSON.stringify(list, null, 2)}\n`);
console.log(`${Object.keys(list).length} of ${heard.length} sounds are recorded`);
