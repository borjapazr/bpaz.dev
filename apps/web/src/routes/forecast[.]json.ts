import { createFileRoute } from '@tanstack/react-router';

import { forecastOfNow } from '../world/forecast/forecast-of-now.ts';

const minute = 60;

/** What the map asks for when somebody enters. It never fails: with no hours, the map makes its weather up. */
export const Route = createFileRoute('/forecast.json')({
  server: {
    handlers: {
      GET: async () => {
        const forecast = await forecastOfNow();
        const lasts = forecast.hours.length > 0 ? 30 * minute : minute;
        return Response.json(forecast, {
          headers: { 'cache-control': `public, max-age=${lasts}` },
        });
      },
    },
  },
});
