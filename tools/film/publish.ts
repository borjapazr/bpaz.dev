/**
 * From the master to what is in the repository: the trailer, light enough for the web, the one for phones,
 * their pictures and the captions of their music, that the website shows, and a preview without sound,
 * because GitHub does not play the videos of a README.
 *
 * It also takes the pictures of the README that come from the film.
 *
 * Usage: `node tools/film/publish.ts [--pictures]`, after `edit.ts`. It needs `ffmpeg`. With `--pictures`,
 * the films and their preview stay as they are: each copy is for ever in the history of the repository.
 */
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

import sharp from 'sharp';

import { shots } from './shots.ts';
import { tallShots, timelineOf } from './timeline.ts';

const run = promisify(execFile);
const master = 'art/build/film/master.mp4';
const onlyPictures = process.argv.includes('--pictures');
const media = 'docs/media';
/** What the website plays: `shared/ui/Trailer.tsx`. */
const site = 'apps/web/public/trailer';
const ffmpeg = (...words: string[]) => run('ffmpeg', ['-y', '-loglevel', 'error', ...words]);

/** Looks at the whole film first, and then spends the bits where they are needed. */
async function makeTrailer(
  from: string,
  to: string,
  notes: string,
  { rate, scale }: { readonly rate: string; readonly scale: string },
): Promise<void> {
  const look = ['-vf', `scale=${scale}:flags=lanczos`, '-b:v', rate, '-passlogfile', notes];
  const picture = ['-c:v', 'libx264', '-preset', 'slower', ...look];
  await ffmpeg('-i', from, ...picture, '-pass', '1', '-an', '-f', 'null', '-');
  await ffmpeg(
    '-i',
    from,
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
    path.join(site, to),
  );
}

/**
 * The same film in AV1, that weighs less than half and looks the same. It is the one that almost everybody sees,
 * and the other one is for whoever cannot play it. The grain is not sent: it is made again when it is played.
 */
async function makeLightTrailer(from: string, to: string, scale: string): Promise<void> {
  const grain = 'tune=0:film-grain=8:film-grain-denoise=1';
  const picture = ['-c:v', 'libsvtav1', '-preset', '6', '-crf', '51', '-g', '150'];
  const look = ['-vf', `scale=${scale}:flags=lanczos`, '-pix_fmt', 'yuv420p10le'];
  const sound = ['-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart'];
  const film = [...look, ...picture, '-svtav1-params', grain, ...sound];
  await ffmpeg('-i', from, ...film, path.join(site, to));
}

/** The one of a phone goes over its network: as many dots as its screen can show, and no more. */
const onAComputer = { rate: '2300k', scale: '1920:-2' };
const onAPhone = { rate: '1250k', scale: '720:-2' };

/** What the preview shows: from, to, and how many times faster. */
const moments = [
  [0.4, 2, 1.6],
  [3.6, 8.6, 3],
  [12.2, 13.9, 1.3],
  [14.2, 15.4, 1.2],
  [17.6, 19.4, 1.3],
  [19.6, 20.4, 1],
  [24.1, 25.9, 1.5],
  [27.2, 28.4, 1.2],
  [30.6, 31.9, 1.2],
  [34.5, 37, 2],
  [46.2, 47.9, 1.2],
  [50.1, 51.4, 1.2],
  [54.6, 55.9, 1.2],
  [58.2, 66, 3.2],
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
  ['village', 0.1, 'village'],
  ['speedboat', 1.75, 'speedboat'],
  ['forge', 1.1, 'forge'],
  ['duel', 0.64, 'duel'],
  ['letters', 0.95, 'letters'],
  ['whale', 1.35, 'whale'],
  ['bikes', 0.9, 'bikes'],
  ['tractor', 1.35, 'tractor'],
] as const;

/** From the shots and not from the master: there they have no words on top. */
function takeStills(): Promise<unknown> {
  return Promise.all(
    stills.map(async ([shot, second, name]) => {
      await sharp(await pictureOf(`art/build/film/${shot}.mp4`, second))
        .resize({ width: 1440 })
        .jpeg({ quality: 84, mozjpeg: true })
        .toFile(path.join(media, `${name}.jpg`));
    }),
  );
}

/** What there is on the screen before somebody presses: a shot with no words on top, at a second. */
const poster = { shot: 'hello', second: 0.35 };

async function pictureOf(film: string, second: number): Promise<Buffer> {
  const args = ['-ss', String(second), '-i', film, '-frames:v', '1', '-f', 'image2pipe'];
  const { stdout } = await run('ffmpeg', ['-loglevel', 'error', ...args, '-c:v', 'png', '-'], {
    encoding: 'buffer',
    maxBuffer: 2 ** 27,
  });
  return stdout;
}

async function makePosters(): Promise<void> {
  const { shot, second } = poster;
  const [wide, tall] = await Promise.all([
    pictureOf(`art/build/film/${shot}.mp4`, second),
    pictureOf(`art/build/film/tall/${shot}.mp4`, second),
  ]);
  await Promise.all([
    sharp(wide)
      .resize({ width: 1600 })
      .avif({ quality: 56 })
      .toFile(path.join(site, 'poster.avif')),
    // For search engines, that do not all read AVIF
    sharp(wide)
      .resize({ width: 1280 })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(path.join(site, 'poster.jpg')),
    sharp(tall)
      .resize({ width: 1080, height: 1350, fit: 'cover' })
      .avif({ quality: 54 })
      .toFile(path.join(site, 'poster-tall.avif')),
  ]);
}

/** Nobody speaks in the film, so what is written is what is heard. Until which shot, and what. */
const heard = [
  [
    'skim',
    {
      es: 'La música suena a lo lejos',
      gl: 'A música soa ao lonxe',
      en: 'The music sounds far away',
    },
  ],
  ['jen', { es: 'Entra toda la banda', gl: 'Entra toda a banda', en: 'The whole band comes in' }],
  ['nightfall', { es: 'La música se aleja', gl: 'A música afástase', en: 'The music steps back' }],
  ['granary', { es: 'Vuelve, y crece', gl: 'Volve, e medra', en: 'It comes back, and grows' }],
  ['farewell', { es: 'Todos a la vez', gl: 'Todos á vez', en: 'Everybody at once' }],
  [null, { es: 'El último acorde', gl: 'O último acorde', en: 'The last chord' }],
] as const;

const clock = (seconds: number) =>
  `00:${String(Math.floor(seconds / 60)).padStart(2, '0')}:${(seconds % 60).toFixed(3).padStart(6, '0')}`;

/** A film with fewer shots has fewer changes too. */
function captionsOf(isTall: boolean, locale: 'es' | 'gl' | 'en'): string {
  const { cuts, end } = timelineOf(isTall ? tallShots : shots);
  let from = 0;
  const cues = heard.flatMap(([until, words]) => {
    const to = until === null ? end : cuts.find(({ name }) => name === until)?.at;
    if (to === undefined || to <= from) return [];
    const cue = `${clock(from)} --> ${clock(Math.min(to, from + 3.5))}\n♪ ${words[locale]} ♪`;
    from = to;
    return [cue];
  });
  return `WEBVTT\n\n${cues.join('\n\n')}\n`;
}

const makeCaptions = () =>
  Promise.all(
    (['es', 'gl', 'en'] as const).flatMap((locale) =>
      [false, true].map((isTall) =>
        writeFile(
          path.join(site, `${isTall ? 'tall' : 'wide'}.${locale}.vtt`),
          captionsOf(isTall, locale),
        ),
      ),
    ),
  );

await mkdir(site, { recursive: true });
const folder = await mkdtemp(path.join(tmpdir(), 'film-'));
await Promise.all([
  takeStills(),
  ...(onlyPictures
    ? []
    : [
        makePreview(folder),
        makePosters(),
        makeCaptions(),
        makeLightTrailer(master, 'trailer.av1.mp4', onAComputer.scale),
        makeLightTrailer('art/build/film/tall/master.mp4', 'trailer-tall.av1.mp4', onAPhone.scale),
        makeTrailer(master, 'trailer.mp4', path.join(folder, 'pass'), onAComputer),
        makeTrailer(
          'art/build/film/tall/master.mp4',
          'trailer-tall.mp4',
          path.join(folder, 'tall'),
          onAPhone,
        ),
      ]),
]);
await rm(folder, { recursive: true });
