import { type Forecast, forecastSchema, noForecast } from '../domain/forecast.ts';

/** What our server knows about the sky of there. If it does not answer, the map makes its own weather up. */
export async function loadForecast(): Promise<Forecast> {
  try {
    const response = await fetch('/forecast.json', { priority: 'low' });
    return response.ok ? forecastSchema.parse(await response.json()) : noForecast;
  } catch {
    return noForecast;
  }
}
