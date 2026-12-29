/**
 * Asks for the sounds of the map and leaves them ready for the website.
 *
 * Usage: node tools/sound/record.ts [--plan] [--again] [--ready] [ids…]
 *
 * `--plan` only says what would be asked for and what it would cost. `--again` asks for another take of
 * something that is already there. To choose a take, delete the ones that are worse from
 * `.private/sounds/takes` and run it once more: it only asks for what is missing. `--ready` asks for nothing: it only
 * leaves ready what there is, with what is borrowed for what has no take yet.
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
import { ambiences, type Borrowed, effects, ingredients, type Order, scores } from './orders.ts';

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
  options: { plan: { type: 'boolean' }, again: { type: 'boolean' }, ready: { type: 'boolean' } },
});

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

const recorded = async (id: string) =>
  existsSync(takes)
    ? (await readdir(takes))
        .filter((name) => new RegExp(`^${id}-\\d+\\.mp3$`).test(name))
        .toSorted()
    : [];

/** How many are missing. The rest of the takes are not thrown away: they are another way of saying it. */
async function missingOf({ id, order }: Job): Promise<number> {
  const takesHere = await recorded(id);
  if (values.ready) return 0;
  // What is borrowed is heard, and it is still missing
  const heardNow = order.until ? [] : (published[id]?.files ?? []);
  const { length } = takesHere.length > 0 ? takesHere : heardNow;
  return Math.max(0, (order.takes ?? 1) - length) + (values.again ? 1 : 0);
}

const missing = await Promise.all(jobs.map(async (job) => ({ job, count: await missingOf(job) })));
const minutes = missing.reduce((sum, { job, count }) => sum + (job.order.seconds * count) / 60, 0);
const cost = missing.reduce(
  (sum, { job: { order }, count }) =>
    sum + ((order.seconds * count) / 60) * (order.music ? prices.music : prices.effect),
  0,
);
const requests = missing.reduce((sum, { count }) => sum + count, 0);
console.log(`${requests} to ask for: ${minutes.toFixed(1)} minutes, some $${cost.toFixed(2)}`);
if (values.plan) {
  for (const { job, count } of missing) {
    if (count > 0)
      console.log(`\n${job.id} ×${count}, ${job.order.seconds} s\n  ${job.order.text}`);
  }
  process.exit(0);
}

// `.env` is not read before: whoever only wants to see the plan does not need a key
if (requests > 0 && existsSync(path.join(root, '.env'))) {
  process.loadEnvFile(path.join(root, '.env'));
}
await mkdir(takes, { recursive: true });
for (const { job, count } of missing) {
  for (let take = 0; take < count; take++) {
    // eslint-disable-next-line no-await-in-loop
    const sound = await (job.order.music
      ? makeMusic(job.order.music)
      : makeEffect({ ...job.order, isLoop: job.isLoop }));
    // eslint-disable-next-line no-await-in-loop
    const last = (await recorded(job.id)).at(-1)?.match(/-(\d+)\.mp3$/)?.[1] ?? '0';
    // eslint-disable-next-line no-await-in-loop
    await writeFile(path.join(takes, `${job.id}-${Number(last) + 1}.mp3`), sound);
    console.log(`${job.id}: take ${Number(last) + 1}`);
  }
}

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

/** A part of another piece, for what still has none of its own. Null if that piece is not on this computer. */
async function borrow({ id, order }: Job, { file, from, to, fades, touch }: Borrowed) {
  const source = path.join(root, file);
  if (!existsSync(source)) return null;
  const draft = path.join(workshop, 'draft.mp3');
  const whole = `[0:a]atrim=${from}:${to},asetpts=PTS-STARTPTS${touch ? `,${touch}` : ''}`;
  // One turn of the knob for all of it: what begins far away has to stay far away
  const listen = `-hide_banner -i ${source} -map [out] -f null - -filter_complex`.split(' ');
  const { stderr } = await run('ffmpeg', [...listen, `${whole},ebur128=framelog=quiet[out]`]);
  const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(stderr)?.[1] ?? order.loudness);
  const knob = `volume=${(order.loudness - loud).toFixed(2)}dB,alimiter=limit=0.8:level=false`;
  // The fade is measured from the end, by turning it round
  const filter = `${whole},${knob},areverse,afade=t=in:d=${fades},areverse[out]`;
  const write = `-y -loglevel error -i ${source} -map [out] -ar 44100 -ac 2 -b:a 96k -map_metadata -1`;
  await run('ffmpeg', [...write.split(' '), '-filter_complex', filter, draft]);
  return publish(draft, `${id}-0`);
}

/** As loud as it has to be, with no silence before it, and as light as a picture. */
async function prepare(file: string, { isLoop, order }: Job): Promise<string> {
  const { mix } = order;
  const trimmed = isLoop ? '' : 'silenceremove=start_periods=1:start_threshold=-50dB,';
  const draft = path.join(workshop, 'draft.mp3');
  const touch = order.touch ? `,${order.touch}` : '';
  const cut = order.cut ? `${order.cut},` : '';
  const filters = `${trimmed}${cut}loudnorm=I=${order.loudness}:TP=-2:LRA=11${touch}`;
  const [ears, weight] = isLoop || order.music ? ['2', '96k'] : ['1', '80k'];
  const others = await Promise.all(
    (mix?.with ?? []).map(async (id) => (await recorded(id))[0] ?? id),
  );
  await (mix
    ? run(
        'ffmpeg',
        [
          '-y',
          '-loglevel',
          'error',
          '-i',
          file,
          ...others.flatMap((other) => ['-i', other]),
          '-filter_complex',
          mix.filter,
          '-map',
          '[out]',
          '-ar',
          '44100',
          '-ac',
          '2',
          '-b:a',
          '112k',
          '-map_metadata',
          '-1',
          '../draft.mp3',
        ],
        { cwd: takes },
      )
    : run(
        'ffmpeg',
        `-y -loglevel error -i ${file} -af ${filters} -ar 44100 -ac ${ears} -b:a ${weight} -map_metadata -1 ../draft.mp3`.split(
          ' ',
        ),
        { cwd: takes },
      ));
  return publish(draft, file.replace('.mp3', ''));
}

const list: List = {};
for (const job of heard) {
  const files: string[] = [];
  // eslint-disable-next-line no-await-in-loop
  for (const take of await recorded(job.id)) files.push(await prepare(take, job));
  // Without its takes on this computer, what is published stays as it is
  const before = published[job.id];
  if (files.length === 0 && job.order.until) {
    // eslint-disable-next-line no-await-in-loop
    const borrowed = await borrow(job, job.order.until);
    if (borrowed) files.push(borrowed);
  }
  if (files.length > 0) list[job.id] = { files, gain: 1 };
  else if (before) list[job.id] = before;
}
const used = new Set(Object.values(list).flatMap(({ files }) => files));
for (const name of await readdir(shelf)) {
  // eslint-disable-next-line no-await-in-loop
  if (name.endsWith('.mp3') && !used.has(name)) await rm(path.join(shelf, name));
}
await writeFile(path.join(shelf, 'list.json'), `${JSON.stringify(list, null, 2)}\n`);
console.log(`${Object.keys(list).length} of ${heard.length} sounds are recorded`);
