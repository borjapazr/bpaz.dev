/**
 * Puts other music on the films that are already published. Their picture is copied as it is, dot by dot: nothing has to
 * be filmed, edited nor made light again.
 *
 * Usage: node tools/film/change-music.ts [<piece>]
 *
 * After `arrange-music.ts` with the same piece, and once more with `--tall`. It needs `ffmpeg`.
 */
import { execFile } from 'node:child_process';
import { rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';

const run = promisify(execFile);
const site = 'apps/web/public/trailer';
/** It writes on what is published, so a word that it does not know stops it here. */
const [piece = 'fiesta-bass', ...others] = parseArgs({ allowPositionals: true }).positionals;
if (others.length > 0) throw new Error(`One piece at a time, and not also ${others.join(', ')}`);
/** As loud as what plays on the web, in LUFS. The same as in `edit.ts`. */
const loudness = -15;

const ffmpeg = async (...words: readonly string[]) => run('ffmpeg', ['-y', ...words]);
const listens = '-filter_complex [0:a]ebur128=framelog=quiet[heard] -map [heard] -f null -'.split(
  ' ',
);

async function loudnessOf(file: string): Promise<number> {
  const { stderr } = await ffmpeg('-hide_banner', '-nostats', '-i', file, ...listens);
  const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(stderr)?.[1]);
  if (Number.isNaN(loud)) throw new Error(`${file} cannot be heard`);
  return loud;
}

/** The light one is for who may be paying for it. */
const films = [
  { name: 'trailer.mp4', shape: '', weight: '160k' },
  { name: 'trailer.av1.mp4', shape: '', weight: '128k' },
  { name: 'trailer-tall.mp4', shape: '-tall', weight: '160k' },
  { name: 'trailer-tall.av1.mp4', shape: '-tall', weight: '128k' },
] as const;

await Promise.all(
  films.map(async ({ name, shape, weight }) => {
    const music = `art/build/film/music/${piece}${shape}-arranged.wav`;
    const film = path.join(site, name);
    const draft = path.join(site, `draft-${name}`);
    const louder = `volume=${(loudness - (await loudnessOf(music))).toFixed(2)}dB,alimiter=limit=0.85:level=false`;
    try {
      const same =
        '-map 0:v -map 1:a -map_metadata 0 -c:v copy -shortest -movflags +faststart'.split(' ');
      const sound = ['-af', louder, '-c:a', 'aac', '-b:a', weight];
      await ffmpeg('-loglevel', 'error', '-i', film, '-i', music, ...same, ...sound, draft);
      await rename(draft, film);
    } finally {
      await rm(draft, { force: true });
    }
    console.log(`${name}: ${music}`);
  }),
);
