import type { FestivalId, PlaceId } from '@bpaz/contracts';
import type { Ref, RefObject } from 'react';

import type { SkyNow } from '../scene/sky/hours.ts';
import type { World } from '../scene/world.ts';
import { type InstrumentHandle, MapInstrument } from './MapInstrument.tsx';
import { SkyClock } from './SkyClock.tsx';
import type { ChooseSky } from './use-staged-sky.ts';

import styles from './WorldPage.module.css';

interface InstrumentsProps {
  readonly ref: Ref<InstrumentHandle>;
  readonly world: RefObject<World | null>;
  readonly place: PlaceId | undefined;
  readonly festival: FestivalId | undefined;
  /** Null until there is a map with its hour. */
  readonly sky: SkyNow | null;
  readonly isAway: boolean;
  /** Without one, the whole map. */
  readonly onPlace: (id: PlaceId | undefined) => void;
  readonly onOverview: () => void;
  readonly onSky: ChooseSky;
}

/** What moves the map and says how it is: the compass and, under it, the clock of the sky. */
export function Instruments({
  ref,
  world,
  place,
  festival,
  sky,
  isAway,
  onPlace,
  onOverview,
  onSky,
}: InstrumentsProps) {
  return (
    <div className={styles['instrument']}>
      <MapInstrument
        ref={ref}
        place={place}
        steering={() => world.current?.steering}
        isAway={isAway}
        onPlace={onPlace}
        onOverview={onOverview}
      />
      {sky ? (
        <SkyClock
          now={sky}
          festival={festival}
          onChoose={onSky}
          onNow={() => {
            onSky({ hour: null, weather: null });
            if (festival) onPlace(undefined);
          }}
        />
      ) : null}
    </div>
  );
}
