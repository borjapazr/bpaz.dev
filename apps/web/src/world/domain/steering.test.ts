import { describe, expect, it } from 'vitest';

import { isTurning, readWheel, wantedTurn } from './steering.ts';

/** As the events of the browser are: what they say is in their class, and not in each one. */
class Press {
  get button() {
    return 0;
  }
  get deltaX() {
    return 0;
  }
  get deltaY() {
    return -10;
  }
  get ctrlKey() {
    return true;
  }
  get shiftKey() {
    return false;
  }
  get altKey() {
    return false;
  }
}

const none = { ctrlKey: false, shiftKey: false, altKey: false };

describe('how the map is steered (NAV-21)', () => {
  it('moves with the main button, and turns with the other two', () => {
    expect([0, 1, 2].map((button) => isTurning({ ...none, button }))).toEqual([false, true, true]);
  });

  it('turns with any of the keys that other maps use, for who has a trackpad', () => {
    for (const key of ['ctrlKey', 'shiftKey', 'altKey'] as const) {
      expect(isTurning({ ...none, button: 0, [key]: true })).toBe(true);
    }
  });

  it('hears the keys of a real event, which are not its own', () => {
    expect(isTurning(new Press())).toBe(true);
    expect(readWheel(new Press())).toEqual(
      readWheel({ ...none, ctrlKey: true, deltaX: 0, deltaY: -10 }),
    );
  });

  it('comes closer with the wheel, and faster with two fingers that open', () => {
    const wheel = readWheel({ ...none, deltaX: 0, deltaY: -10 });
    const pinch = readWheel({ ...none, ctrlKey: true, deltaX: 0, deltaY: -10 });
    if (wheel.does !== 'zoom' || pinch.does !== 'zoom') throw new Error('They have to zoom');
    expect(wheel.factor).toBeLessThan(1);
    expect(pinch.factor).toBeLessThan(wheel.factor);
  });

  it('slides with two fingers sideways, and with Shift it turns', () => {
    expect(readWheel({ ...none, deltaX: 20, deltaY: 3 })).toEqual({ does: 'slide', right: 10 });
    const turn = readWheel({ ...none, shiftKey: true, deltaX: 20, deltaY: 0 });
    expect(turn).toMatchObject({ does: 'turn', azimuth: 0.1 });
  });

  it('never jumps, however hard the wheel is thrown', () => {
    const [much, more] = [600, 6000].map((deltaY) => readWheel({ ...none, deltaX: 0, deltaY }));
    expect(much).toEqual(more);
  });

  it('does not turn while two fingers only open', () => {
    expect(wantedTurn(0.1)).toBe(0);
    expect(wantedTurn(-0.5)).toBeCloseTo(-0.34);
  });
});
