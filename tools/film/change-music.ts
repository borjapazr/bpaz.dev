/**
 * Puts another sound on the films that are already published. Their picture is copied as it is, dot by dot: nothing has
 * to be filmed, edited nor made light again.
 *
 * Usage: node tools/film/change-music.ts [<piece>] [--to <folder>]
 *
 * After `mise run film:sound`, or `arrange-music.ts` and `mix-sound.ts` with the same piece. With `--to`, what is
 * published stays as it is and the new ones are left there, to listen to them first. It needs `ffmpeg`.
 */
import { execFile } from 'node:child_process';
import { mkdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';

const run = promisify(execFile);
const site = 'apps/web/public/trailer';
/** It writes on what is published, so a word that it does not know stops it here. */
const {
  values: { to: shelf },
  positionals: [piece = 'fiesta-bass', ...others],
} = parseArgs({ allowPositionals: true, options: { to: { type: 'string', default: site } } });
if (others.length > 0) throw new Error(`One piece at a time, and not also ${others.join(', ')}`);
await mkdir(shelf, { recursive: true });

/** The light one is for who may be paying for it. */
const films = [
  { name: 'trailer.mp4', shape: '', weight: '160k' },
  { name: 'trailer.av1.mp4', shape: '', weight: '128k' },
  { name: 'trailer-tall.mp4', shape: '-tall', weight: '160k' },
  { name: 'trailer-tall.av1.mp4', shape: '-tall', weight: '128k' },
] as const;

await Promise.all(
  films.map(async ({ name, shape, weight }) => {
    const sound = `art/build/film/music/${piece}${shape}-mixed.wav`;
    const film = path.join(site, name);
    const draft = path.join(shelf, `draft-${name}`);
    try {
      const same =
        '-map 0:v -map 1:a -map_metadata 0 -c:v copy -shortest -movflags +faststart'.split(' ');
      // As it comes: `mix-sound.ts` has already said how loud it is
      const heard = ['-c:a', 'aac', '-b:a', weight];
      const inputs = ['-y', '-loglevel', 'error', '-i', film, '-i', sound];
      await run('ffmpeg', [...inputs, ...same, ...heard, draft]);
      await rename(draft, path.join(shelf, name));
    } finally {
      await rm(draft, { force: true });
    }
    console.log(`${path.join(shelf, name)}: ${sound}`);
  }),
);
