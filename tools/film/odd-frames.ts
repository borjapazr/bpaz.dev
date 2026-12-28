/**
 * Looks for the frame that has nothing to do with the one before nor with the one after, when those two
 * do look alike: a jump that lasts one frame. Nobody can say what they have seen, but everybody notices.
 *
 * Usage: `node tools/film/odd-frames.ts <film.mp4>`.
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);

const [film] = process.argv.slice(2);
if (!film) throw new Error('Which film?');

const [side, framesPerSecond] = [96, 30];
const size = side * side;
const { stdout: pictures } = await run(
  'ffmpeg',
  ['-v', 'error', '-i', film]
    .concat(['-vf', `scale=${String(side)}:${String(side)}`])
    .concat(['-pix_fmt', 'gray', '-f', 'rawvideo', '-']),
  { maxBuffer: 2 ** 30, encoding: 'buffer' },
);

/** How different two frames are, in levels of grey. */
function between(one: number, other: number): number {
  let sum = 0;
  for (let at = 0; at < size; at++) {
    sum += Math.abs((pictures[one * size + at] ?? 0) - (pictures[other * size + at] ?? 0));
  }
  return sum / size;
}

const odd = Array.from({ length: pictures.length / size - 2 }, (_, index) => index + 1).filter(
  (index) => {
    const alone = Math.min(between(index, index - 1), between(index, index + 1));
    return alone > 4 && alone > 1.6 * between(index - 1, index + 1);
  },
);
for (const index of odd) {
  console.warn(`a frame on its own at second ${(index / framesPerSecond).toFixed(2)}`);
}
if (odd.length > 0) process.exitCode = 1;
else console.warn('no frame on its own');
