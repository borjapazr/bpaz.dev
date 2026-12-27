import type { OnScreen, Project } from './builder-paths.ts';
import { pieces } from './pieces.ts';
import { ease, heightLeft, landingSeconds, moments, smoothstep } from './timeline.ts';

/** The room of a letter in the title of the page, in pixels. */
export interface LetterRoom extends OnScreen {
  readonly width: number;
  readonly height: number;
}

export interface FlyingLetter {
  /** From its place on the page. */
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly turn: number;
  readonly opacity: number;
}

const stones = pieces.filter(({ id }) => id === 'letters');
/** Half way down, the letter of the page becomes the one of stone. */
const meets = landingSeconds * 0.62;

const gone: FlyingLetter = { x: 0, y: 0, scale: 1, turn: 0, opacity: 0 };

/**
 * The title of the page is the name on the hill: its letters go up slowly, glide there and come
 * down made of stone. One arc each, with no corners.
 */
export function lettersAt(
  clock: number,
  project: Project,
  rooms: readonly LetterRoom[],
): FlyingLetter[] {
  return rooms.map((room, index) => {
    const stone = stones[index];
    const [part] = stone?.parts ?? [];
    if (!stone || !part) return gone;
    const [x, z, width, , turn] = part;
    const arrives = stone.lands - meets;
    const walked = (clock - moments.start) / (arrives - moments.start);
    const amount = ease((walked - index * 0.012) / 0.9);
    const y = stone.at[1] + 2.45 + stone.fallsFrom * heightLeft(arrives, stone.lands);
    const [dx, dz] = [(Math.cos(turn) * width) / 2, (-Math.sin(turn) * width) / 2];
    const left = project(x - dx, y, z - dz);
    const right = project(x + dx, y, z + dz);
    const size = Math.hypot(right.x - left.x, right.y - left.y) / room.width;
    const climb = Math.sin(amount * Math.PI);
    return {
      x: ((left.x + right.x) / 2 - room.x - room.width / 2) * amount,
      y: ((left.y + right.y) / 2 - room.y - room.height / 2) * amount - climb * 60,
      scale: 1 + (size - 1) * amount,
      turn:
        Math.atan2(right.y - left.y, right.x - left.x) * amount +
        climb * (index % 2 === 0 ? -0.05 : 0.05),
      opacity: 1 - smoothstep(0.86, 1, walked),
    };
  });
}
