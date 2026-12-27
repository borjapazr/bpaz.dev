/**
 * Films the trailer: every shot, frame by frame, always the same. It needs the website that is being
 * worked on, which is the only one with a film set, and `ffmpeg`.
 *
 * Usage: start `pnpm dev`, then `node tools/film/shoot.ts [--proof] [shots…]`. The proof is three pictures
 * of each shot, to see whether the camera is where it has to be.
 */
import { execFile } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import { promisify } from 'node:util';

import { openSet } from './set.ts';
import { type Shot, shots } from './shots.ts';

const run = promisify(execFile);
const isProof = process.argv.includes('--proof');
const names = process.argv.slice(2).filter((word) => !word.startsWith('--'));
const site = process.env['SITE'] ?? 'http://localhost:3000';
const folder = 'art/build/film';
const framesPerSecond = 30;
const size = { width: 1920, height: 1080 };

/** On the map there is only map. On the website, everything that a visitor sees. */
const onlyTheMap = `header, aside, output, [class*="bar"], [class*="instrument"], [class*="card"],
  [class*="plate"], [class*="builders"] { visibility: hidden !important; }`;

const set = await openSet({
  site,
  size,
  framesPerSecond,
  density: isProof ? 0.5 : 1,
});

async function shoot({ name, seconds, path, opening, prepare, each, isWebsite = false }: Shot) {
  const frames = Math.round(seconds * framesPerSecond);
  const film = await set.open(path, opening);
  const { page } = film;
  if (!isWebsite) {
    await page.waitForSelector('[data-state=complete]', { state: 'attached', timeout: 90_000 });
    await page.addStyleTag({ content: onlyTheMap });
    // Who lives on the map comes when it is complete
    await page.waitForTimeout(2500);
  } else await page.waitForLoadState('networkidle');
  await film.hold();
  await prepare?.(film);
  const stills = `${folder}/${name}`;
  await rm(stills, { recursive: true, force: true });
  await mkdir(stills, { recursive: true });
  // A long take is looked at every second
  const proofs = new Set(
    seconds > 6
      ? Array.from({ length: seconds }, (_, second) => second * framesPerSecond + 6)
      : [0, Math.floor(frames / 2), frames - 1],
  );
  for (let frame = 0; frame < frames; frame++) {
    // One frame after another: that is what a film is
    await each?.(film, frame / Math.max(1, frames - 1), frame / framesPerSecond);
    await film.frame();
    if (isProof && !proofs.has(frame)) continue;
    await film.shoot(`${stills}/${String(frame).padStart(4, '0')}.jpg`);
  }
  await film.close();
  console.warn(`${name}: ${frames} frames`);
  if (isProof) return;
  // Almost without loss: it is Bloodshot who makes the last copy
  const pictures = ['-framerate', String(framesPerSecond), '-i', `${stills}/%04d.jpg`];
  const codec = ['-c:v', 'libx264', '-crf', '10', '-preset', 'fast', '-pix_fmt', 'yuv420p'];
  const colour = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
  const range = ['-vf', 'scale=out_color_matrix=bt709:out_range=tv'];
  await run('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    ...pictures,
    ...codec,
    ...colour,
    ...range,
    `${folder}/${name}.mp4`,
  ]);
}

for (const shot of shots.filter(({ name }) => names.length === 0 || names.includes(name))) {
  await shoot(shot);
}
await set.close();
