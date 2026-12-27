/**
 * Writes when each shot begins, for whoever plays the music: `art/build/film/marks.json`.
 *
 * Usage: `node tools/film/marks.ts`.
 */
import { mkdir, writeFile } from 'node:fs/promises';

import { shots } from './shots.ts';
import { tallShots, timelineOf } from './timeline.ts';

const folder = 'art/build/film';
await mkdir(`${folder}/tall`, { recursive: true });
for (const [film, to] of [
  [shots, folder],
  [tallShots, `${folder}/tall`],
] as const) {
  const { cuts, end } = timelineOf(film);
  const marks = Object.fromEntries(cuts.map(({ name, at }) => [name, at]));
  // eslint-disable-next-line no-await-in-loop
  await writeFile(`${to}/marks.json`, JSON.stringify({ ...marks, over: end }, null, 2));
  console.warn(`${to}: ${String(cuts.length)} shots, ${String(end)} seconds`);
}
