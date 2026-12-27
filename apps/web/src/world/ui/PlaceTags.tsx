import { placeTexts } from '@bpaz/content';
import { nearTo, type PlaceId, zoneIds, zones } from '@bpaz/contracts';
import { Link, useHydrated } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { stampsMemory } from './memories.ts';
import { useMemory } from './memory.ts';

import styles from './PlaceTags.module.css';

/** Names of places. The ones where the visitor has already been carry a mark. */
function PlaceTags({ places }: Readonly<{ places: readonly PlaceId[] }>) {
  const locale = useLocale();
  const visited = useMemory(stampsMemory);
  const isHydrated = useHydrated();
  return (
    <ul className={styles['tags']}>
      {places.map((id) => (
        <li key={id}>
          <Link
            to="/$locale/world/{-$place}"
            params={{ locale, place: id }}
            search={{}}
            resetScroll={false}
            data-visited={isHydrated && visited.includes(id)}
          >
            {placeTexts[locale][id].name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** What else there is where somebody is. It is all that the card of a place says of the others. */
export function PlacesNear({ place }: Readonly<{ place: PlaceId }>) {
  const { near } = useSiteText().world;
  return (
    <nav className={styles['near']} aria-label={near}>
      <h2>{near}</h2>
      <PlaceTags places={nearTo(place)} />
    </nav>
  );
}

/** All of them, by the part of the country where they are. */
export function PlacesByZone() {
  const text = useSiteText().world;
  return (
    <nav className={styles['zones']} aria-label={text.places}>
      {zoneIds.map((id) => (
        <section key={id}>
          <h2>{text.zones[id]}</h2>
          <PlaceTags places={zones[id]} />
        </section>
      ))}
    </nav>
  );
}
