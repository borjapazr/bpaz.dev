import { describe, expect, it } from 'vitest';

import { createAttention } from './attention.ts';

const looks = (attention: ReturnType<typeof createAttention>, seen: readonly boolean[]) =>
  seen.map((isInFront) => attention.look(isInFront));

describe('who is in front of the map (SND-16)', () => {
  it('is there from the beginning, also with another window next to it', () => {
    expect(looks(createAttention(false), [true, false, false])).toEqual([true, true, true]);
  });

  it('has not come back because the window is seen for a moment', () => {
    const attention = createAttention(false);
    attention.leave();
    // It goes past, with another one in front or without staying
    expect(looks(attention, [false, false, true, false, true])).toEqual(Array(5).fill(false));
    attention.leave();
    expect(attention.look(true)).toBe(false);
  });

  it('comes back when they stay, or at once if they press something', () => {
    const attention = createAttention(true);
    expect(looks(attention, [true, true, false])).toEqual([false, true, true]);
    attention.leave();
    attention.press();
    expect(attention.look(false)).toBe(true);
  });
});
