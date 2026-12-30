import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { insist } from './insist.ts';

const page = new EventTarget();

describe('asking for a piece of the map (PRF-18)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('navigator', { onLine: true });
    vi.stubGlobal('addEventListener', page.addEventListener.bind(page));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('asks once for what comes', async () => {
    const ask = vi.fn<() => Promise<string>>(async () => 'here');
    await expect(insist(ask)).resolves.toBe('here');
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('asks again after a bad moment', async () => {
    const ask = vi
      .fn<() => Promise<string>>(async () => 'here')
      .mockRejectedValueOnce(new Error('Failed to fetch'));
    const comes = insist(ask);
    await vi.advanceTimersByTimeAsync(700);
    await expect(comes).resolves.toBe('here');
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it('waits for the network when there is none, however long it is', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    const ask = vi
      .fn<() => Promise<string>>(async () => 'here')
      .mockRejectedValueOnce(new Error('Failed to fetch'));
    const comes = insist(ask);
    await vi.advanceTimersByTimeAsync(600_000);
    expect(ask).toHaveBeenCalledTimes(1);
    page.dispatchEvent(new Event('online'));
    await expect(comes).resolves.toBe('here');
  });

  it('says that it does not come when it has asked four times', async () => {
    const ask = vi.fn<() => Promise<string>>(async () => {
      throw new Error('404');
    });
    const comes = insist(ask).catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(comes).resolves.toEqual(new Error('404'));
    expect(ask).toHaveBeenCalledTimes(4);
  });
});
