/**
 * Films the trailer: every shot, frame by frame, always the same. It needs the website that is being
 * worked on, which is the only one with a film set, and `ffmpeg`.
 *
 * Usage: start `pnpm dev`, then `node tools/film/shoot.ts [--proof] [--tall] [--part 1/2] [shots…]`.
 *
 * - `--proof`: four small pictures of each shot, to see whether the camera is where it has to be.
 * - `--draft`: every frame, small and fast, for the test of flashes. It goes to `draft`.
 * - `--tall`: for phones. Only the shots that are in that film.
 * - `--stills`: only the pictures of the README that are of a shot, each one at its moment. It leaves the film as it is.
 * - `--part 1/2`: the first half of them, for two of these at the same time.
 */
import { execFile } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import { parseArgs, promisify } from 'node:util';

import sharp from 'sharp';

import { type FilmPage, openSet, type Part } from './set.ts';
import type { Frame, Shot } from './shot.ts';
import { shots, takes } from './shots.ts';
import { wantedStills } from './stills.ts';

const run = promisify(execFile);
const off = { type: 'boolean', default: false } as const;
const {
  values: { proof: isProof, tall: isTall, draft: isDraft, stills: isStill, part: which },
  positionals: names,
} = parseArgs({
  allowPositionals: true,
  options: { proof: off, tall: off, draft: off, stills: off, part: { type: 'string' } },
});
const [part = 1, parts = 1] = (which ?? '').split('/').map((word) => Number(word) || 1);
/** A picture may be of something that was filmed and is not in the film. */
const all = isStill ? takes : shots;
const known = new Set(all.map(({ name }) => name));
const unknown = names.filter((name) => !known.has(name));
// Without a name it films everything, and that is an hour
if (unknown.length > 0) throw new Error(`Not in this film: ${unknown.join(', ')}`);
const site = process.env['SITE'] ?? 'http://localhost:3000';
const folder = `art/build/film${isTall ? '/tall' : ''}${isDraft ? '/draft' : ''}`;
const framesPerSecond = 30;
const size = isTall ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
/** Half of the frame, as in the cinema, and in how many moments it is seen. */
const shutter = 0.55;
const moments = isProof || isDraft ? 6 : 12;

/** On the map there is only map. On the website, everything that a visitor sees. */
const onlyTheMap = `header, aside, output, [class*="bar"], [class*="instrument"], [class*="card"],
  [class*="plate"], [class*="builders"] { visibility: hidden !important; }`;

const set = await openSet({
  site,
  size,
  framesPerSecond,
  density: isProof || isDraft ? 0.5 : 1,
});

/** Where the page is looked at, between one frame of the script and the next. */
function partAt(frames: readonly Frame[], seconds: number): Part {
  const next = Math.max(
    1,
    frames.findIndex(({ at }) => at > seconds),
  );
  const isOver = seconds >= (frames.at(-1)?.at ?? 0);
  const [one, other] = isOver ? [frames.at(-1), frames.at(-1)] : [frames[next - 1], frames[next]];
  if (!one || !other) return { x: 0.5, y: 0.5, wide: 1 };
  const amount = one === other ? 0 : (seconds - one.at) / (other.at - one.at);
  const soft = 0.6 * amount * amount * (3 - 2 * amount) + 0.4 * amount;
  const mix = (axis: 'x' | 'y' | 'wide') => one[axis] + (other[axis] - one[axis]) * soft;
  return { x: mix('x'), y: mix('y'), wide: mix('wide') };
}

/** The same, while the shutter is open. When nothing moves there is nothing to mix. */
function partsAt(frames: readonly Frame[], seconds: number): readonly Part[] {
  const open = 0.8 / framesPerSecond;
  const [first, last] = [partAt(frames, seconds), partAt(frames, seconds + open)];
  const moves = Math.abs(first.wide - last.wide) + Math.abs(first.y - last.y);
  if (moves < 0.0006) return [first];
  return Array.from({ length: 6 }, (_, moment) => partAt(frames, seconds + (open * moment) / 6));
}

/** Several pictures in one, as the film sees them while the shutter is open. */
async function mixPictures(pictures: readonly string[], to: string): Promise<void> {
  const inputs = pictures.flatMap((picture) => ['-i', picture]);
  const mix = ['-filter_complex', `mix=inputs=${String(pictures.length)}`, '-q:v', '1'];
  await run('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, ...mix, to]);
  await Promise.all(pictures.map((picture) => rm(picture)));
}

/** All of them, or only the last one: what is before it still has to happen. */
async function takeFrames(
  film: FilmPage,
  shot: Shot,
  stills: string,
  only?: number,
): Promise<number> {
  const { seconds, act, page, pace, rig } = shot;
  const frames = Math.round(seconds * framesPerSecond);
  if (rig) await film.rig(typeof rig === 'function' ? await rig(film) : rig, seconds);
  const proofs = new Set([0, 0.33, 0.66, 1].map((amount) => Math.round((frames - 1) * amount)));
  const end = only === undefined ? frames : Math.min(frames, only + 1);
  for (let index = 0; index < end; index++) {
    const now = index / framesPerSecond;
    // One frame after another: that is what a film is
    /* eslint-disable no-await-in-loop */
    await act?.(film, now, (second) => index === Math.round(second * framesPerSecond));
    const speed = pace?.(now) ?? 1;
    const file = `${stills}/${String(index).padStart(4, '0')}.jpg`;
    const isWanted = only === undefined ? !isProof || proofs.has(index) : index === only;
    if (page) {
      // While the world stands still there is no trail to leave, and words have to be sharp
      const times = now > (shot.trailFrom ?? 0) ? (shot.trail ?? 1) : 1;
      if (times === 1) {
        await film.frame(speed);
        if (isWanted) await film.shoot(file, partsAt(page, now));
      } else {
        const drops: string[] = [];
        for (let time = 0; time < times; time++) {
          await film.frame(speed / times);
          drops.push(`${stills}/part-${String(time)}.jpg`);
          if (isWanted) await film.shoot(drops[time] ?? '', partsAt(page, now));
        }
        if (isWanted) await mixPictures(drops, file);
      }
    } else {
      const { shutter: open = shutter, calm = 1 } = shot;
      const exposure = { index, pace: speed, shutter: open, calm };
      await film.expose(isWanted ? file : null, { ...exposure, moments: isWanted ? moments : 2 });
    }
    /* eslint-enable no-await-in-loop */
  }
  return frames;
}

/** Almost without loss: it is Bloodshot who makes the last copy. */
async function join(stills: string, to: string): Promise<void> {
  const pictures = ['-framerate', String(framesPerSecond), '-i', `${stills}/%04d.jpg`];
  const codec = ['-c:v', 'libx264', '-crf', '10', '-preset', 'fast', '-pix_fmt', 'yuv420p'];
  const colour = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
  const range = ['-vf', 'scale=out_color_matrix=bt709:out_range=tv'];
  await run('ffmpeg', ['-y', '-loglevel', 'error', ...pictures, ...codec, ...colour, ...range, to]);
}

/** The moment of a shot that is in the README, and nothing else of it. */
async function shootStill(shot: Shot, second: number, name: string): Promise<void> {
  const folderOf = `${folder}/stills/${name}`;
  const last = Math.round(second * framesPerSecond);
  await onSet(shot, folderOf, async (film) => {
    await takeFrames(film, shot, folderOf, last);
  });
  await sharp(`${folderOf}/${String(last).padStart(4, '0')}.jpg`)
    .resize({ width: 1440 })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(`docs/media/${name}.jpg`);
  console.warn(`docs/media/${name}.jpg`);
}

async function shoot(shot: Shot): Promise<void> {
  const { name } = shot;
  const stills = `${folder}/${name}`;
  let frames = 0;
  await onSet(shot, stills, async (film) => {
    frames = await takeFrames(film, shot, stills);
  });
  if (!isProof && !isDraft) await join(stills, `${folder}/${name}.mp4`);
  console.warn(`${name}: ${String(frames)} frames`);
}

/** Opens the page of a shot, waits for everybody to be there, and lets it be filmed. */
async function onSet(
  shot: Shot,
  stills: string,
  take: (film: FilmPage) => Promise<void>,
): Promise<void> {
  const { path, opening, prepare } = shot;
  const film = await set.open(path, opening);
  const { page } = film;
  if (shot.page) await page.waitForLoadState('networkidle');
  else {
    await page.waitForSelector('[data-state=complete]', { state: 'attached', timeout: 90_000 });
    await page.addStyleTag({ content: onlyTheMap });
    // Who lives on the map comes when it is complete
    await page.waitForTimeout(2000);
  }
  await film.hold();
  await prepare?.(film);
  await rm(stills, { recursive: true, force: true });
  await mkdir(stills, { recursive: true });
  await take(film);
  await film.close();
}

const wanted = all
  .filter(({ tall }) => !isTall || tall)
  .map((shot) => (isTall ? Object.assign({}, shot, shot.tall) : shot))
  .filter(({ name }) => names.length === 0 || names.includes(name))
  .filter((_, index) => index % parts === part - 1);
for (const shot of wanted) {
  const still = wantedStills.find(([name]) => name === shot.name);
  if (isStill && !still) continue;
  try {
    // eslint-disable-next-line no-await-in-loop
    await (isStill && still ? shootStill(shot, still[1], still[2]) : shoot(shot));
  } catch (error) {
    // The others are still worth it, and this one says why
    console.error(`${shot.name}: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
await set.close();
