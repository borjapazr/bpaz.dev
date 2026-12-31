import { beforeEach, describe, expect, it, vi } from 'vitest';

import { canvases } from './canvases.ts';

/** A canvas with a card that somebody can take away. */
function createCanvas() {
  let isLost = false;
  return {
    tabIndex: -1,
    removeAttribute() {},
    getContext: () => ({ isContextLost: () => isLost }),
    lose() {
      isLost = true;
    },
  };
}

describe('the canvas of the map is the same one in every visit (PRF-06)', () => {
  const made: ReturnType<typeof createCanvas>[] = [];
  beforeEach(() => {
    made.length = 0;
    vi.stubGlobal('document', {
      createElement() {
        const canvas = createCanvas();
        made.push(canvas);
        return canvas;
      },
    });
    // What another test has left there
    canvases.take(false);
    made.length = 0;
  });

  it('comes back when somebody has left it clean, once', () => {
    const first = canvases.take(false);
    canvases.keep(first, false);
    expect(canvases.take(false)).toBe(first);
    expect(canvases.take(false)).not.toBe(first);
    expect(made).toHaveLength(2);
  });

  it('can be reached with the keyboard', () => {
    expect(canvases.take(false).tabIndex).toBe(0);
  });

  it('is another when a phone has taken its card away', () => {
    const first = canvases.take(false);
    made[0]?.lose();
    canvases.keep(first, false);
    expect(canvases.take(false)).not.toBe(first);
  });

  it('is another for the light map: how it is smoothed is said only once', () => {
    const first = canvases.take(false);
    canvases.keep(first, false);
    expect(canvases.take(true)).not.toBe(first);
  });
});
