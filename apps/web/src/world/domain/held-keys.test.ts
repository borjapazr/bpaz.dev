import { describe, expect, it } from 'vitest';

import { createHeldKeys } from './held-keys.ts';

describe('the keys that move the map (NAV-21)', () => {
  it('count while they are down', () => {
    const keys = createHeldKeys();
    keys.press('ArrowLeft');
    keys.read();
    expect(keys.has('arrowleft')).toBe(true);
    keys.release('ArrowLeft');
    keys.read();
    expect(keys.isAny).toBe(false);
  });

  it('count once though they have gone down and up between two drawings', () => {
    const keys = createHeldKeys();
    keys.press('Shift');
    keys.press('ArrowLeft');
    keys.release('ArrowLeft');
    keys.release('Shift');
    expect(keys.has('arrowleft') && keys.has('shift')).toBe(true);
    keys.read();
    expect(keys.isAny).toBe(false);
  });

  it('stay down when they are pressed again before anybody looks', () => {
    const keys = createHeldKeys();
    keys.press('w');
    keys.release('w');
    keys.press('W');
    keys.read();
    expect(keys.has('w')).toBe(true);
  });

  it('are forgotten when the keyboard goes somewhere else', () => {
    const keys = createHeldKeys();
    keys.press('w');
    keys.forget();
    expect(keys.isAny).toBe(false);
  });
});
