import { type RefObject, useEffect, useEffectEvent } from 'react';

import { mapRemote, type MapState, type MapWish } from '../../shared/stage/map-remote.ts';
import { currentTheme } from '../../shared/theme/theme.ts';
import type { SkyNow } from '../scene/sky/hours.ts';
import type { World } from '../scene/world.ts';
import { hourOf } from './hour-of.ts';
import { moveMap } from './move-map.ts';
import type { ChooseSky } from './use-staged-sky.ts';

interface Options {
  readonly world: RefObject<World | null>;
  readonly isDrawn: boolean;
  readonly sky: SkyNow | null;
  readonly secretsFound: number;
  readonly chooseSky: ChooseSky;
  readonly goToOverview: () => void;
}

/** What is asked of the map from outside it: by Jen, by the agent of the browser, by the theme and by the keyboard. */
export function useMapWishes({
  world,
  isDrawn,
  sky,
  secretsFound,
  chooseSky,
  goToOverview,
}: Options): void {
  const lookAtTheMap = useEffectEvent((): MapState | null =>
    sky
      ? {
          hour: `${String(Math.floor(sky.hour)).padStart(2, '0')}:${String(Math.floor((sky.hour % 1) * 60)).padStart(2, '0')}`,
          isNight: sky.hour < sky.daylight.rises || sky.hour > sky.daylight.sets,
          weather: sky.weather,
          secretsFound,
        }
      : null,
  );
  const obey = useEffectEvent((wish: MapWish) => {
    if ('fireworks' in wish) world.current?.celebrate();
    else if (wish.move === 'whole-country') goToOverview();
    else if (world.current) moveMap(world.current.steering, wish.move);
  });
  useEffect(() => {
    if (!isDrawn) return;
    return mapRemote.hold(
      (wish) => {
        obey(wish);
      },
      () => lookAtTheMap(),
    );
  }, [isDrawn]);

  const askForSky = useEffectEvent(chooseSky);
  useEffect(() => {
    // Who asks for a dark page here is asking for the night, and the other way round
    const theme = new MutationObserver(() => {
      askForSky({ hour: hourOf(currentTheme()) });
    });
    theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    return () => {
      theme.disconnect();
    };
  }, []);

  useEffect(() => {
    const leave = (event: KeyboardEvent) => {
      const isWriting = event.target instanceof HTMLInputElement && event.target.type !== 'range';
      const isBusy = document.querySelector('dialog[open], :popover-open') !== null;
      if (event.defaultPrevented || isWriting || isBusy) return;
      if (event.key !== 'Escape' && event.key !== '0') return;
      if (document.documentElement.dataset['entrance']) world.current?.skip();
      else goToOverview();
    };
    document.addEventListener('keydown', leave);
    return () => {
      document.removeEventListener('keydown', leave);
    };
  }, [goToOverview, world]);
}
