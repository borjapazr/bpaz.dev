import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** As who opens the page again: only the browser remembers. */
async function openAgain() {
  vi.resetModules();
  return (await import('./secrets-memory.ts')).secretsMemory;
}

describe('the memory of the secrets', () => {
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

  it('counts each one once, and is still there another day', async () => {
    const memory = await openAgain();
    expect(memory.read()).toEqual([]);
    expect(memory.add('letters')).toBe(true);
    expect(memory.add('bikes')).toBe(true);
    expect(memory.add('letters')).toBe(false);
    expect((await openAgain()).read()).toEqual(['letters', 'bikes']);
  });

  it('forgets what is not on the map any more, and does not trust what it finds', async () => {
    localStorage.setItem('secrets', '["letters", "a doubloon"]');
    expect((await openAgain()).read()).toEqual(['letters']);
    localStorage.setItem('secrets', '{ not even a list');
    expect((await openAgain()).read()).toEqual([]);
  });

  it('works in a browser that keeps nothing, until the page is closed', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem() {
        throw new Error('there is no room');
      },
    });
    const memory = await openAgain();
    expect(memory.add('letters')).toBe(true);
    expect(memory.read()).toEqual(['letters']);
  });

  it('tells whoever is looking at the notebook', async () => {
    const memory = await openAgain();
    const listener = vi.fn<() => void>();
    const leave = memory.subscribe(listener);
    memory.add('copita');
    memory.add('copita');
    leave();
    memory.add('bikes');
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
