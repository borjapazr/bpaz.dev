import { visitChapters, type VisitStep, visitTexts } from '@bpaz/content';
import { finishedTour, guidedTour } from '@bpaz/contracts';
import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';

import styles from './VisitBar.module.css';

/** How much of a chapter has been seen, from 0 to 1. */
function seenOf(id: (typeof visitChapters)[number]['id'], { chapter, number, total }: VisitStep) {
  const [here, one] = [chapter, id].map((name) =>
    visitChapters.findIndex((other) => other.id === name),
  );
  if (here === one) return number / total;
  return (one ?? 0) < (here ?? 0) ? 1 : 0;
}

/**
 * How the guided visit goes: its chapters, each one as long as its stops, and the way to the next
 * one. It has an end, and it says so.
 */
export function VisitBar({ step }: Readonly<{ step: VisitStep }>) {
  const locale = useLocale();
  const { tour } = useSiteText().world;
  const text = visitTexts[locale];
  const search = { tour: guidedTour };
  return (
    <nav className={styles['visit']} aria-label={text.name}>
      <p aria-live="polite">{text.where(text.chapters[step.chapter], step.number, step.total)}</p>
      <ol>
        {visitChapters.map(({ id, stops }) => (
          <li key={id} style={{ flexGrow: stops.length }}>
            <Link
              to="/$locale/world/{-$place}"
              params={{ locale, place: stops[0] }}
              search={search}
              aria-label={text.goTo(text.chapters[id])}
              title={text.chapters[id]}
              aria-current={id === step.chapter ? 'step' : undefined}
              resetScroll={false}
            >
              <span style={{ scale: `${seenOf(id, step)} 1` }} />
            </Link>
          </li>
        ))}
      </ol>
      <div>
        {step.before ? (
          <Link
            to="/$locale/world/{-$place}"
            params={{ locale, place: step.before }}
            search={search}
            aria-label={tour.previous}
            resetScroll={false}
          >
            <LineIcon name="back" />
          </Link>
        ) : null}
        {step.after ? (
          <Link
            to="/$locale/world/{-$place}"
            params={{ locale, place: step.after }}
            search={search}
            className={styles['next']}
            resetScroll={false}
          >
            {tour.next}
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
            {text.finish}
          </Link>
        )}
        <Link
          to="/$locale/world/{-$place}"
          params={{ locale, place: step.place }}
          search={{}}
          aria-label={text.leave}
          title={text.leave}
          resetScroll={false}
        >
          <LineIcon name="close" />
        </Link>
      </div>
    </nav>
  );
}
