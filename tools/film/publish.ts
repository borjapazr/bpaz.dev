/**
 * From the master to what is in the repository: the trailer, light enough for the web, and a preview
 * without sound, because GitHub does not play the videos of a README.
 *
 * It also takes the pictures of the README that come from the film.
 *
 * Usage: `node tools/film/publish.ts`, after `edit.ts`. It needs `ffmpeg`.
 */
import { execFile } from 'node:child_process';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

import sharp from 'sharp';

const run = promisify(execFile);
const master = 'art/build/film/master.mp4';
const media = 'docs/media';
const ffmpeg = (...words: string[]) => run('ffmpeg', ['-y', '-loglevel', 'error', ...words]);

/** Looks at the whole film first, and then spends the bits where they are needed. */
async function makeTrailer(notes: string): Promise<void> {
  const picture = ['-c:v', 'libx264', '-preset', 'slower', '-b:v', '2300k', '-passlogfile', notes];
  await ffmpeg('-i', master, ...picture, '-pass', '1', '-an', '-f', 'null', '-');
  await ffmpeg(
    '-i',
    master,
    ...picture,
    '-pass',
    '2',
    '-maxrate',
    '7M',
    '-bufsize',
    '12M',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-movflags',
    '+faststart',
    path.join(media, 'trailer.mp4'),
  );
}

/** What the preview shows: from, to, and how many times faster. */
const moments = [
  [0.4, 3.6, 1.6],
  [5.2, 13.4, 2.4],
  [14.4, 16.9, 1.6],
  [29.6, 31.4, 1.4],
  [46.4, 48.9, 1.4],
  [49.2, 51.2, 1.4],
  [56.4, 59.2, 1.3],
] as const;

const previewRate = 12;

async function makePreview(stills: string): Promise<void> {
  const cuts = moments.map(
    ([from, to, faster], index) =>
      `[0:v]trim=${String(from)}:${String(to)},setpts=(PTS-STARTPTS)/${String(faster)}[v${String(index)}]`,
  );
  const all = moments.map((_, index) => `[v${String(index)}]`).join('');
  const join = `${all}concat=n=${String(moments.length)},fps=${String(previewRate)},scale=800:-2:flags=lanczos`;
  const filter = ['-filter_complex', `${cuts.join(';')};${join}`];
  await ffmpeg('-i', master, ...filter, '-an', path.join(stills, 'preview-%04d.png'));
  const pictures = (await readdir(stills)).filter((name) => name.startsWith('preview-')).toSorted();
  await sharp(
    pictures.map((name) => path.join(stills, name)),
    { join: { animated: true } },
  )
    .webp({
      quality: 50,
      effort: 5,
      loop: 0,
      delay: pictures.map(() => Math.round(1000 / previewRate)),
    })
    .toFile(path.join(media, 'trailer-preview.webp'));
}

/** Pictures of the README that a visitor has to earn: which shot, at what second, and their name. */
const stills = [
  ['cows', 2.1, 'cows'],
  ['letters', 1.25, 'letters'],
  ['whale', 2, 'whale'],
  ['bikes', 0.4, 'bikes'],
  ['tractor', 3.2, 'tractor'],
] as const;

/** From the shots and not from the master: there they have no words on top. */
function takeStills(): Promise<unknown> {
  return Promise.all(
    stills.map(async ([shot, second, name]) => {
      const film = `art/build/film/${shot}.mp4`;
      const args = ['-ss', String(second), '-i', film, '-frames:v', '1', '-f', 'image2pipe'];
      const { stdout } = await run('ffmpeg', ['-loglevel', 'error', ...args, '-c:v', 'png', '-'], {
        encoding: 'buffer',
        maxBuffer: 2 ** 26,
      });
      await sharp(stdout)
        .resize({ width: 1440 })
        .jpeg({ quality: 84, mozjpeg: true })
        .toFile(path.join(media, `${name}.jpg`));
    }),
  );
}

const folder = await mkdtemp(path.join(tmpdir(), 'film-'));
await Promise.all([makeTrailer(path.join(folder, 'pass')), makePreview(folder), takeStills()]);
await rm(folder, { recursive: true });
