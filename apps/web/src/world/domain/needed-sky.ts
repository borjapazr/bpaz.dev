import type { MomentOfDay, SecretId, WeatherId } from '@bpaz/contracts';

import { type Daylight, lightAt } from './hours.ts';
import { weathers } from './weather.ts';

/** What a secret needs to be there, or to be seen. */
interface Need {
  readonly light?: 'day' | 'night';
  readonly weather?: 'dry' | 'clear';
}

/**
 * Only what they really need: each one was looked at by day, by night, in the fog and in a storm. The ones that are not
 * here are seen with any sky, because they are next to a street light, they have their own or they are big and white.
 */
const needs: Partial<Readonly<Record<SecretId, Need>>> = {
  // They do not come out by day, and some not with clouds
  saucer: { light: 'night', weather: 'clear' },
  moon: { light: 'night', weather: 'clear' },
  lights: { light: 'night', weather: 'dry' },
  swords: { light: 'night', weather: 'dry' },
  trasno: { light: 'night' },
  // With a ball or looking at the stars, on the grass
  mauro: { weather: 'dry' },
  // In the dark, a stone is a shadow, and a black bird or a black boat is nothing
  'two-magpies': { light: 'day' },
  stone: { light: 'day' },
  torc: { light: 'day' },
  bottle: { light: 'day' },
  speedboat: { light: 'day' },
  whale: { light: 'day' },
  dolphins: { light: 'day' },
};

interface Sky {
  readonly hour: number;
  readonly weather: WeatherId;
  readonly daylight: Daylight;
}

/**
 * What has to change in the sky of now for something to be seen. If it can already be seen, nothing. Each hour of the map
 * has its weather, so when the hour changes the weather is said too: nobody has asked for a storm.
 */
export function skyFor(
  what: SecretId,
  { hour, weather, daylight }: Sky,
): { readonly moment?: MomentOfDay; readonly weather?: WeatherId } {
  const { light, weather: wanted } = needs[what] ?? {};
  const { day } = lightAt(hour, daylight);
  const isLit = light === 'day' ? day > 0.4 : light !== 'night' || day < 0.1;
  const { cloud, rain } = weathers[weather];
  const isFine = wanted === 'clear' ? cloud < 0.5 : wanted !== 'dry' || rain === 0;
  if (isLit) return isFine ? {} : { weather: 'clear' };
  return {
    moment: light === 'day' ? 'midday' : 'night',
    weather: isFine ? weather : 'clear',
  };
}
