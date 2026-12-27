import { describe, expect, it } from 'vitest';

import { createWalk, type Outing } from './outing.ts';

const length = 19;
/** Lives so many seconds, frame by frame, and gives back every one. */
function live(walk: ReturnType<typeof createWalk>, seconds: number, isWatched = false): Outing[] {
  return Array.from({ length: seconds * 30 }, () => walk.advance(1 / 30, isWatched));
}

describe('a walk round the square (LIF-04)', () => {
  it('waits a bit, goes all the way round and ends where it began', () => {
    const day = live(createWalk(length), 60);
    expect(day[0]).toEqual({ metres: 0, effort: 0, isOut: false });
    const out = day.filter(({ isOut }) => isOut);
    expect(out.at(-1)?.metres).toBeGreaterThan(length - 0.2);
    expect(day.at(-1)).toEqual({ metres: 0, effort: 0, isOut: false });
  });

  it('never jumps: neither when he leaves nor when he comes back', () => {
    const steps = live(createWalk(length), 60).filter(({ isOut }) => isOut);
    for (const [index, { metres }] of steps.entries()) {
      expect(metres - (steps[index - 1]?.metres ?? 0)).toBeLessThan(0.06);
    }
    expect(steps.at(-1)?.effort).toBeLessThan(0.35);
  });

  it('does not leave while somebody is with him', () => {
    expect(live(createWalk(length), 120, true).some(({ isOut }) => isOut)).toBe(false);
  });

  it('waits for who goes with him', () => {
    const walk = createWalk(length);
    for (let frame = 0; frame < 900; frame++) {
      expect(walk.advance(1 / 30, false, false).isOut).toBe(false);
    }
    expect(walk.advance(1 / 30, false, true).isOut).toBe(true);
  });

  it('comes back sooner when somebody arrives', () => {
    const [alone, watched] = [false, true].map((isWatched) => {
      const walk = createWalk(length);
      live(walk, 16);
      return live(walk, 40, isWatched).findIndex(({ isOut }) => !isOut);
    });
    expect(watched).toBeLessThan((alone ?? 0) * 0.75);
  });
});
