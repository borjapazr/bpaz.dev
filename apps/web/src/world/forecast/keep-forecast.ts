import { type Forecast, foretold, noForecast } from '../domain/forecast.ts';

const minute = 60_000;
/** Nobody makes a new one more often than this. */
const isNewFor = 6 * 60 * minute;
/** After a failure. Meanwhile nobody waits for it, and nobody insists. */
const rests = 5 * minute;

interface Options {
  /** Asks for it outside. It throws when there is none. */
  readonly ask: () => Promise<Forecast>;
  readonly now?: () => number;
  readonly onFailure: (reason: unknown) => void;
}

/**
 * One forecast for everybody, kept in memory. The ones who come in never ask outside: the first one after some hours
 * makes it be asked again, once, and takes the one that there was if it still knows what it is like now.
 */
export function keepForecast({ ask, now = Date.now, onFailure }: Options): () => Promise<Forecast> {
  let kept = noForecast;
  let asksAgainAt = Number.NEGATIVE_INFINITY;
  let coming: Promise<void> | null = null;

  async function renew(): Promise<void> {
    try {
      kept = await ask();
      asksAgainAt = now() + isNewFor;
    } catch (error) {
      asksAgainAt = now() + rests;
      onFailure(error);
    }
    coming = null;
  }
  const isUseful = () => foretold(kept, now() / 1000) !== undefined;

  return async () => {
    if (now() >= asksAgainAt) coming ??= renew();
    if (!isUseful()) await coming;
    return isUseful() ? kept : noForecast;
  };
}
