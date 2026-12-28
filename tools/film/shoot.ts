/**
 * Films the trailer: every shot, frame by frame, always the same. It needs the website that is being
 * worked on, which is the only one with a film set, and `ffmpeg`.
 *
 * Usage: start `pnpm dev`, then `node tools/film/shoot.ts [--proof] [--tall] [--part 1/2] [shots…]`.
 *
 * - `--proof`: four small pictures of each shot, to see whether the camera is where it has to be.
 * - `--draft`: every frame, small and fast, for the test of flashes. It goes to `draft`.
 * - `--tall`: for phones. Only the shots that are in that film.
 * - `--part 1/2`: the first half of them, for two of these at the same time.
 */
import { execFile } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import { promisify } from 'node:util';

import { type FilmPage, openSet, type Part } from './set.ts';
import type { Frame, Shot } from './shot.ts';
import { shots } from './shots.ts';

const run = promisify(execFile);
const [isProof, isTall, isDraft] = ['--proof', '--tall', '--draft'].map((word) =>
  process.argv.includes(word),
);
const [part = 1, parts = 1] = (process.argv[process.argv.indexOf('--part') + 1] ?? '')
  .split('/')
  .map((word) => Number(word) || 1);
const known = new Set(shots.map(({ name }) => name));
const names = process.argv.slice(2).filter((word) => known.has(word));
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

async function takeFrames(film: FilmPage, shot: Shot, stills: string): Promise<number> {
  const { seconds, act, page, pace, rig } = shot;
  const frames = Math.round(seconds * framesPerSecond);
  if (rig) await film.rig(typeof rig === 'function' ? await rig(film) : rig, seconds);
  const proofs = new Set([0, 0.33, 0.66, 1].map((amount) => Math.round((frames - 1) * amount)));
  for (let index = 0; index < frames; index++) {
    const now = index / framesPerSecond;
    // One frame after another: that is what a film is
    /* eslint-disable no-await-in-loop */
    await act?.(film, now, (second) => index === Math.round(second * framesPerSecond));
    const speed = pace?.(now) ?? 1;
    const file = `${stills}/${String(index).padStart(4, '0')}.jpg`;
    const isWanted = !isProof || proofs.has(index);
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

async function shoot(shot: Shot): Promise<void> {
  const { name, path, opening, prepare } = shot;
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
  const stills = `${folder}/${name}`;
  await rm(stills, { recursive: true, force: true });
  await mkdir(stills, { recursive: true });
  const frames = await takeFrames(film, shot, stills);
  await film.close();
  if (!isProof && !isDraft) await join(stills, `${folder}/${name}.mp4`);
  console.warn(`${name}: ${String(frames)} frames`);
}

const wanted = shots
  .filter(({ tall }) => !isTall || tall)
  .map((shot) => (isTall ? Object.assign({}, shot, shot.tall) : shot))
  .filter(({ name }) => names.length === 0 || names.includes(name))
  .filter((_, index) => index % parts === part - 1);
for (const shot of wanted) {
  try {
    // eslint-disable-next-line no-await-in-loop
    await shoot(shot);
  } catch (error) {
    // The others are still worth it, and this one says why
    console.error(`${shot.name}: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
await set.close();
