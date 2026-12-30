import { describe, expect, it, vi } from 'vitest';

import { type Forecast, noForecast } from '../domain/forecast.ts';
import { keepForecast } from './keep-forecast.ts';

const hour = 3_600_000;
/** Two days, from the hour in which it is asked. */
const madeAt = (time: number): Forecast => ({
  from: time / 1000,
  hours: Array.from({ length: 48 }, () => 'rain'),
});

function setUp() {
  let time = 0;
  const ask = vi.fn<() => Promise<Forecast>>(async () => madeAt(time));
  const onFailure = vi.fn<(reason: unknown) => void>();
  const forecast = keepForecast({ ask, now: () => time, onFailure });
  return {
    ask,
    forecast,
    onFailure,
    wait: (milliseconds: number) => {
      time += milliseconds;
    },
  };
}

describe('the forecast that our server keeps (LIF-19)', () => {
  it('is asked once, however many come in at the same time', async () => {
    const { ask, forecast } = setUp();
    const answers = await Promise.all([forecast(), forecast(), forecast()]);
    expect(new Set(answers)).toEqual(new Set([madeAt(0)]));
    await forecast();
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('is asked again after six hours, and nobody waits for the new one', async () => {
    const { ask, forecast, wait } = setUp();
    await forecast();
    wait(5.9 * hour);
    await forecast();
    expect(ask).toHaveBeenCalledTimes(1);
    wait(0.2 * hour);
    const coming = Promise.withResolvers<Forecast>();
    ask.mockReturnValueOnce(coming.promise);
    await expect(forecast()).resolves.toEqual(madeAt(0));
    coming.resolve(madeAt(6 * hour));
    await vi.waitFor(async () => {
      await expect(forecast()).resolves.toEqual(madeAt(6 * hour));
    });
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it('says that it does not know when nobody answers, and does not insist', async () => {
    const { ask, forecast, onFailure, wait } = setUp();
    ask.mockRejectedValueOnce(new Error('nobody is there'));
    await expect(forecast()).resolves.toBe(noForecast);
    await expect(forecast()).resolves.toBe(noForecast);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(onFailure).toHaveBeenCalledTimes(1);
    wait(hour / 10);
    await expect(forecast()).resolves.toEqual(madeAt(hour / 10));
  });

  it('lives on with the last one while it is good, and forgets it when it is old', async () => {
    const { ask, forecast, wait } = setUp();
    await forecast();
    ask.mockRejectedValue(new Error('nobody is there'));
    wait(40 * hour);
    await expect(forecast()).resolves.toEqual(madeAt(0));
    wait(9 * hour);
    await expect(forecast()).resolves.toBe(noForecast);
  });
});
