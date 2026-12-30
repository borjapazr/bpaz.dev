import { type Forecast, noForecast } from '../domain/forecast.ts';
import { keepForecast } from './keep-forecast.ts';
import { askOpenMeteo } from './open-meteo.ts';

/** Who wants the same sky every day, such as the journeys, or has no network: `FORECAST=off`. */
const isWanted = process.env['FORECAST'] !== 'off';

export const forecastOfNow: () => Promise<Forecast> = isWanted
  ? keepForecast({
      ask: askOpenMeteo,
      onFailure(reason) {
        console.warn('There is no forecast, and the map makes its weather up.', reason);
      },
    })
  : async () => noForecast;
