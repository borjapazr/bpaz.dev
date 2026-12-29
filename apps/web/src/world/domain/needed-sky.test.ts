import { type SecretId, secretIds, weatherIds } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { lightAt } from './hours.ts';
import { whoMayCome } from './life/night.ts';
import { skyFor } from './needed-sky.ts';
import { weathers } from './weather.ts';

const winter = { rises: 9, sets: 18.1 };
const at = (hour: number, weather: (typeof weatherIds)[number] = 'clear') => ({
  hour,
  weather,
  daylight: winter,
});

describe('the sky that a secret asks for (LIF-12)', () => {
  it('does not touch what is already right', () => {
    expect(skyFor('stone', at(12, 'storm'))).toEqual({});
    expect(skyFor('trasno', at(23, 'rain'))).toEqual({});
    expect(skyFor('lights', at(2, 'clouds'))).toEqual({});
    expect(skyFor('moon', at(23))).toEqual({});
  });

  it('leaves the night and the rain for who is seen with them', () => {
    const alwaysSeen: SecretId[] = ['copita', 'letters', 'octopus', 'galleon', 'tractor', 'bikes'];
    for (const secret of alwaysSeen) expect(skyFor(secret, at(1, 'storm'))).toEqual({});
  });

  it('brings the day only for what the dark hides, with the weather that there is', () => {
    expect(skyFor('whale', at(22, 'fog'))).toEqual({ moment: 'midday', weather: 'fog' });
  });

  it('brings the night, and takes the clouds away only from who needs it', () => {
    expect(skyFor('trasno', at(12, 'storm'))).toEqual({ moment: 'night', weather: 'storm' });
    expect(skyFor('lights', at(12, 'clouds'))).toEqual({ moment: 'night', weather: 'clouds' });
    expect(skyFor('saucer', at(23, 'fog'))).toEqual({ weather: 'clear' });
  });

  it('is enough for the ones of the night to come, whatever the sky was', () => {
    for (const secret of ['saucer', 'moon', 'lights'] as const)
      for (const weather of weatherIds)
        for (const hour of [0, 6, 9, 13, 18, 19, 21]) {
          const change = skyFor(secret, at(hour, weather));
          const { day } = lightAt(change.moment ? 23 : hour, winter);
          const { cloud, rain } = weathers[change.weather ?? weather];
          expect(whoMayCome({ night: 1 - day, cloud, rain })).toContain(secret);
        }
  });

  it('takes the rain away from who plays on the grass', () => {
    expect(skyFor('mauro', at(12, 'rain'))).toEqual({ weather: 'clear' });
    expect(skyFor('mauro', at(23, 'clouds'))).toEqual({});
  });

  it('by day changes nothing, except for who lives at night', () => {
    const changed = secretIds.filter((id) => Object.keys(skyFor(id, at(13))).length > 0);
    expect(changed.toSorted()).toEqual(['lights', 'moon', 'saucer', 'swords', 'trasno']);
  });
});
