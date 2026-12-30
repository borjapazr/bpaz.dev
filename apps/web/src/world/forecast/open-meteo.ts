import { z } from 'zod';

import { type Forecast, weatherOfCode } from '../domain/forecast.ts';

/** The sky of Santiago, which is in the middle of the map. Nothing of who visits goes with it. */
const address = `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
  latitude: '42.88',
  longitude: '-8.54',
  hourly: 'weather_code',
  forecast_days: '2',
  timezone: 'Europe/Madrid',
  timeformat: 'unixtime',
})}`;

/** Whoever is waiting for it has a map in front of them, and it does not matter much. */
const patience = 4000;

const answerSchema = z.object({
  hourly: z.object({
    /** One for each hour, from the midnight of there. */
    time: z.tuple([z.number().int().positive()], z.number()),
    weather_code: z.array(z.number().int().min(0).max(99)).min(1),
  }),
});

/** Free for who does not make money with it. CC BY 4.0: whoever shows it says where it comes from. */
export async function askOpenMeteo(): Promise<Forecast> {
  const response = await fetch(address, { signal: AbortSignal.timeout(patience) });
  if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
  const { hourly } = answerSchema.parse(await response.json());
  return { from: hourly.time[0], hours: hourly.weather_code.map(weatherOfCode) };
}
