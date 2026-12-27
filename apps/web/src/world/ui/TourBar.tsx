import { visitTexts } from '@bpaz/content';
import { finishedTour, type PlaceId, writeTour } from '@bpaz/contracts';
import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';

import styles from './TourBar.module.css';

interface TourBarProps {
  readonly stops: readonly PlaceId[];
  readonly place: PlaceId;
}

/** Where the visitor is in a tour, and the way to the next stop. The tour lives in the address. */
export function TourBar({ stops, place }: TourBarProps) {
  const locale = useLocale();
  const text = useSiteText().world.tour;
  const here = stops.indexOf(place);
  const search = { tour: writeTour(stops) };
  const [before, after] = [stops[here - 1], stops[here + 1]];
  return (
    <nav className={styles['tour']} aria-label={text.name}>
      {before ? (
        <Link
          to="/$locale/world/{-$place}"
          params={{ locale, place: before }}
          search={search}
          aria-label={text.previous}
          resetScroll={false}
        >
          <LineIcon name="back" />
        </Link>
      ) : null}
      <span>{text.stop(here + 1, stops.length)}</span>
      {after ? (
        <Link
          to="/$locale/world/{-$place}"
          params={{ locale, place: after }}
          search={search}
          className={styles['next']}
          resetScroll={false}
        >
          {text.next}
          <LineIcon name="arrow" />
        </Link>
      ) : (
        <Link
          to="/$locale/world/{-$place}"
          params={wholeMap(locale)}
          search={{ tour: finishedTour }}
          className={styles['next']}
          resetScroll={false}
        >
          {visitTexts[locale].finish}
        </Link>
      )}
      <Link
        to="/$locale/world/{-$place}"
        params={{ locale, place }}
        search={{}}
        aria-label={text.leave}
        title={text.leave}
        resetScroll={false}
      >
        <LineIcon name="close" />
      </Link>
    </nav>
  );
}
