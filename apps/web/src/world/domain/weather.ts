import { type WeatherId, weatherIds } from '@bpaz/contracts';

/** Everything from 0 to 1. */
export interface Weather {
  readonly cloud: number;
  readonly rain: number;
  readonly mist: number;
  readonly wind: number;
  /** Lightning, a black sky and a sea that breaks. It is what tells a storm from a day of rain. */
  readonly storm: number;
}

export const weathers: Readonly<Record<WeatherId, Weather>> = {
  clear: { cloud: 0.16, rain: 0, mist: 0, wind: 0.14, storm: 0 },
  clouds: { cloud: 0.6, rain: 0, mist: 0, wind: 0.35, storm: 0 },
  drizzle: { cloud: 0.86, rain: 0.4, mist: 0.2, wind: 0.12, storm: 0 },
  rain: { cloud: 1, rain: 0.82, mist: 0.26, wind: 0.35, storm: 0 },
  fog: { cloud: 0.55, rain: 0, mist: 0.72, wind: 0.03, storm: 0 },
  storm: { cloud: 1, rain: 1, mist: 0.2, wind: 1, storm: 1 },
};

/** What it can turn into. Each day starts from the chances of its season. */
const next: Readonly<Record<WeatherId, readonly WeatherId[]>> = {
  clear: ['clouds', 'clouds', 'clouds', 'fog'],
  clouds: ['clear', 'clear', 'clear', 'drizzle', 'rain'],
  drizzle: ['clouds', 'clouds', 'rain', 'fog'],
  rain: ['drizzle', 'clouds', 'clouds', 'storm'],
  fog: ['clear', 'clear', 'drizzle'],
  storm: ['rain', 'clouds'],
};
const chances = {
  winter: 'clouds clouds clouds clouds clear clear clear clear drizzle drizzle rain fog storm',
  spring: 'clouds clouds clouds clear clear clear clear clear drizzle rain fog',
  summer: 'clear clear clear clear clear clear clear clouds clouds clouds fog drizzle',
  autumn: 'clouds clouds clouds clouds clear clear clear clear drizzle rain fog storm',
} as const;

function seasonOf(day: number): keyof typeof chances {
  const ofYear = ((day - 10_957) % 365.25) + 1;
  if (ofYear < 80 || ofYear >= 355) return 'winter';
  if (ofYear < 172) return 'spring';
  return ofYear < 266 ? 'summer' : 'autumn';
}

const isWeather = (value: string | undefined): value is WeatherId =>
  weatherIds.some((id) => id === value);

/**
 * One weather for the whole map and for everybody: eight stretches of three hours, always the
 * same for the same day. It is not the real one, only one that could be.
 */
export function weatherOf(day: number, hour: number): WeatherId {
  let seed = (day * 48_271 + 28) % 2_147_483_647;
  const chance = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  const choose = (options: readonly string[]): WeatherId => {
    const chosen = options[Math.floor(chance() * options.length)];
    return isWeather(chosen) ? chosen : 'clear';
  };
  chance();
  let weather = choose(chances[seasonOf(day)].split(' '));
  for (let stretch = 0; stretch < Math.floor(hour / 3); stretch++) {
    if (chance() < 0.45) weather = choose(next[weather]);
  }
  return weather;
}
