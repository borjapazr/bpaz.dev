import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createMemory } from './memory.ts';

/** As who opens the page again: only the browser remembers. */
const openAgain = () => createMemory('found', ['whale', 'moon', 'bottle']);

describe('what a visitor has found', () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('counts each one once, and is still there another day', () => {
    const memory = openAgain();
    expect(memory.read()).toEqual([]);
    expect(memory.add('whale')).toBe(true);
    expect(memory.add('bottle')).toBe(true);
    expect(memory.add('whale')).toBe(false);
    expect(openAgain().read()).toEqual(['whale', 'bottle']);
  });

  it('forgets what is not on the map any more, and does not trust what it finds', () => {
    localStorage.setItem('found', '["whale", "a doubloon"]');
    expect(openAgain().read()).toEqual(['whale']);
    localStorage.setItem('found', '{ not even a list');
    expect(openAgain().read()).toEqual([]);
  });

  it('works in a browser that keeps nothing, until the page is closed', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem() {
        throw new Error('there is no room');
      },
    });
    const memory = openAgain();
    expect(memory.add('whale')).toBe(true);
    expect(memory.read()).toEqual(['whale']);
  });

  it('tells whoever is looking, only when there is something new', () => {
    const memory = openAgain();
    const listener = vi.fn<() => void>();
    const leave = memory.subscribe(listener);
    memory.add('moon');
    memory.add('moon');
    leave();
    memory.add('bottle');
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
