import { type WeatherId, weatherIdSchema } from '@bpaz/contracts';
import { z } from 'zod';

/** What the sky of there is going to be like, hour by hour. With no hours, nobody knows. */
export const forecastSchema = z.object({
  /** When the first hour begins, in seconds since 1970. */
  from: z.number(),
  hours: z.array(weatherIdSchema),
});
export type Forecast = Readonly<z.infer<typeof forecastSchema>>;

export const noForecast: Forecast = { from: 0, hours: [] };

/**
 * The codes of the World Meteorological Organization go from a clear sky to a storm with hail: this is the last one of
 * each of ours. Snow is rain here, as it nearly always is when it gets to Santiago.
 */
const lastCodes: readonly (readonly [WeatherId, number])[] = [
  ['clear', 1],
  ['clouds', 3],
  ['fog', 48],
  ['drizzle', 57],
  ['rain', 94],
];

export function weatherOfCode(code: number): WeatherId {
  return lastCodes.find(([, last]) => code <= last)?.[0] ?? 'storm';
}

const hourInSeconds = 3600;

/** The one of a moment, in seconds since 1970. Undefined for the ones that it does not know about. */
export function foretold({ from, hours }: Forecast, moment: number): WeatherId | undefined {
  return hours[Math.floor((moment - from) / hourInSeconds)];
}
