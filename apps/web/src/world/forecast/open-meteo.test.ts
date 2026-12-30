import { afterEach, describe, expect, it, vi } from 'vitest';

import { askOpenMeteo } from './open-meteo.ts';

const answering = (body: unknown, status = 200) => {
  const ask = vi.fn<typeof fetch>(async () => Response.json(body, { status }));
  vi.stubGlobal('fetch', ask);
  return ask;
};
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('what is asked outside (LIF-19)', () => {
  it('turns the answer into hours of ours, and tells nothing about anybody', async () => {
    const ask = answering({
      utc_offset_seconds: 3600,
      hourly: { time: [1_767_049_200, 1_767_052_800], weather_code: [3, 95] },
    });
    await expect(askOpenMeteo()).resolves.toEqual({
      from: 1_767_049_200,
      hours: ['clouds', 'storm'],
    });
    expect(ask).toHaveBeenCalledExactlyOnceWith(
      'https://api.open-meteo.com/v1/forecast?latitude=42.88&longitude=-8.54&hourly=weather_code&forecast_days=2&timezone=Europe%2FMadrid&timeformat=unixtime',
      { signal: expect.any(AbortSignal) },
    );
  });

  it('does not believe whatever comes', async () => {
    answering({ error: true, reason: 'Too many calls' }, 429);
    await expect(askOpenMeteo()).rejects.toThrow('429');
    answering({ hourly: { time: [], weather_code: [] } });
    await expect(askOpenMeteo()).rejects.toThrow('time');
    answering({ hourly: { time: [1], weather_code: ['rain'] } });
    await expect(askOpenMeteo()).rejects.toThrow('weather_code');
  });
});
