import { describe, expect, it } from 'vitest';

import { createBacklog } from './backlog.ts';

/** A card that takes so many milliseconds for each drawing, one after another. */
function cardThatTakes(cost: number) {
  const done = new Map<WebGLSync, number>();
  let free = 0;
  let clock = 0;
  return {
    done,
    at: (now: number) => {
      clock = now;
    },
    // The numbers are the ones of WebGL 2
    card: {
      SIGNALED: 0x91_19,
      SYNC_STATUS: 0x91_14,
      SYNC_GPU_COMMANDS_COMPLETE: 0x91_17,
      fenceSync: () => {
        const mark: WebGLSync = {};
        free = Math.max(free, clock) + cost;
        done.set(mark, free);
        return mark;
      },
      getSyncParameter: (mark: WebGLSync) => ((done.get(mark) ?? 0) <= clock ? 0x91_19 : 0x91_18),
      deleteSync: (mark: WebGLSync | null) => {
        if (mark) done.delete(mark);
      },
    } as const,
  };
}

function play(cost: number, turns: number) {
  const { card, done, at } = cardThatTakes(cost);
  const backlog = createBacklog(card);
  let [drawn, most] = [0, 0];
  for (let turn = 0; turn < turns; turn++) {
    const now = turn * 16;
    at(now);
    if (!backlog.isBehind(now)) {
      backlog.asked(now);
      drawn += 1;
    }
    most = Math.max(most, done.size);
  }
  return { drawn, most };
}

describe('what the card has still to do (PRF-17)', () => {
  it('never holds back one that keeps up', () => {
    expect(play(15, 600).drawn).toBe(600);
  });

  it('gives a slow one all that it can do, and hardly anything in its queue', () => {
    const { drawn, most } = play(40, 600);
    expect(drawn).toBeGreaterThan(600 * (16 / 40) - 2);
    expect(most).toBeLessThanOrEqual(4);
  });

  it('does not let a program that draws have a minute of work waiting', () => {
    const { drawn, most } = play(1000, 600);
    expect(drawn).toBeLessThan(15);
    expect(most).toBeLessThanOrEqual(4);
  });
});
