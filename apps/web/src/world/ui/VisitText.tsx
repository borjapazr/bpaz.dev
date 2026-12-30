import { firstStop, parchmentTexts, type VisitStop, visitTexts } from '@bpaz/content';
import { guidedTour } from '@bpaz/contracts';
import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';
import { PlaceStamp } from './PlaceStamp.tsx';
import { PlaceText } from './SightText.tsx';

import styles from './VisitText.module.css';

/** What a stop of the visit says. The card of the place is there too, for who wants to know more. */
export function StopText({ stop }: Readonly<{ stop: VisitStop }>) {
  const { stops, more } = visitTexts[useLocale()];
  return (
    <>
      <PlaceStamp key={stop} place={stop} />
      <p>{stops[stop]}</p>
      <details className={styles['more']}>
        <summary>{more}</summary>
        <PlaceText place={stop} />
      </details>
    </>
  );
}

/** For who arrives for the first time: only two things to choose from. */
export function Invitation({ onAnswer }: Readonly<{ onAnswer: () => void }>) {
  const locale = useLocale();
  const { invitation, start, alone } = visitTexts[locale];
  return (
    <>
      <p>{invitation}</p>
      <nav className={`${styles['ways']} ${styles['choice']}`} aria-label={start}>
        <Link
          to="/$locale/world/{-$place}"
          params={{ locale, place: firstStop }}
          search={{ tour: guidedTour }}
          onClick={onAnswer}
          resetScroll={false}
        >
          {start}
          <LineIcon name="arrow" />
        </Link>
        <button type="button" onClick={onAnswer}>
          {alone}
        </button>
      </nav>
    </>
  );
}

/** The visit has an end, and from there everything is open. */
export function EndOfVisit() {
  const locale = useLocale();
  const { end } = visitTexts[locale];
  const { home } = useSiteText();
  return (
    <>
      <p>{end.text}</p>
      <nav className={styles['ways']} aria-label={end.title}>
        <Link
          to="/$locale/world/{-$place}"
          params={wholeMap(locale)}
          search={{}}
          resetScroll={false}
        >
          {end.explore}
          <LineIcon name="arrow" />
        </Link>
        <Link
          to="/$locale/world/{-$place}"
          params={wholeMap(locale)}
          search={{ open: 'parchment' }}
          resetScroll={false}
        >
          {parchmentTexts[locale].open}
          <LineIcon name="scroll" />
        </Link>
        <Link to="/$locale/writing" params={{ locale }}>
          {home.read}
          <LineIcon name="arrow" />
        </Link>
      </nav>
    </>
  );
}
