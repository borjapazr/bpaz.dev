import { placeTexts, tours } from '@bpaz/content';
import { type PlaceId, placeIds, writeTour } from '@bpaz/contracts';
import { Link, useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { stageCover } from '../../shared/stage/stage-cover.ts';
import { ExternalLink } from '../../shared/ui/ExternalLink.tsx';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';
import { onPhone } from '../../shared/ui/on-phone.ts';
import type { World, WorldState } from '../scene/run-world.ts';
import { coverOf } from './cover-of.ts';
import { type InstrumentHandle, MapInstrument } from './MapInstrument.tsx';
import { TourBar } from './TourBar.tsx';
import { WorldCard } from './WorldCard.tsx';

import styles from './WorldPage.module.css';

interface WorldPageProps {
  readonly place: PlaceId | undefined;
  /** The stops of the tour that the visitor is following, if there is one. */
  readonly tour: readonly PlaceId[] | null;
}

/**
 * The world, with its text. The text is in the HTML from the start; the 3D arrives on top of it,
 * by layers, and nothing is lost if it never does.
 */
export function WorldPage({ place, tour }: WorldPageProps) {
  const locale = useLocale();
  const navigate = useNavigate();
  const { world: text } = useSiteText();
  const canvas = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLElement>(null);
  const instrument = useRef<InstrumentHandle>(null);
  const world = useRef<World | null>(null);
  const [state, setState] = useState<WorldState>('loading');
  const [percent, setPercent] = useState(0);
  const [isFolded, setIsFolded] = useState(false);
  const [isAway, setIsAway] = useState(place !== undefined);
  const firstPlace = useRef(place);

  const open = useCallback(
    (id: PlaceId | undefined) => {
      setIsFolded(false);
      void navigate({
        to: '/$locale/world/{-$place}',
        params: id ? { locale, place: id } : wholeMap(locale),
        search: {},
        resetScroll: false,
      });
    },
    [locale, navigate],
  );
  // The world outlives the change of language, and always has to call the last one
  const lastOpen = useRef(open);
  useEffect(() => {
    lastOpen.current = open;
  }, [open]);

  const goToOverview = useCallback(() => {
    world.current?.goToOverview();
    if (place) open(undefined);
  }, [open, place]);

  useEffect(() => {
    let left = false;
    async function enter(): Promise<void> {
      // Three.js and the scene are downloaded only by who enters the world
      const { runWorld } = await import('../scene/run-world.ts');
      if (left || !canvas.current) return;
      world.current = runWorld({
        canvas: canvas.current,
        place: firstPlace.current,
        onProgress: setPercent,
        onPlace: (id) => {
          lastOpen.current(id);
        },
        onExplore: () => {
          // On a phone the card has half of the screen, and now the map needs it
          if (onPhone()) setIsFolded(true);
        },
        onView: (view, away) => {
          instrument.current?.show(view);
          setIsAway(away);
        },
        onState: (next) => {
          setState(next);
          stageCover.set(next === 'ready' || next === 'complete');
        },
      });
      if (card.current) world.current.cover(coverOf(card.current));
    }
    void enter();
    return () => {
      left = true;
      world.current?.stop();
      world.current = null;
      stageCover.set(false);
    };
  }, []);

  useEffect(() => {
    world.current?.goTo(place);
  }, [place]);

  useEffect(() => {
    if (!card.current) return;
    // While the card folds, the map follows it step by step
    const watch = new ResizeObserver(() => {
      if (card.current) world.current?.cover(coverOf(card.current));
    });
    watch.observe(card.current);
    return () => {
      watch.disconnect();
    };
  }, []);

  useEffect(() => {
    const leave = (event: KeyboardEvent) => {
      const isWriting = event.target instanceof HTMLInputElement && event.target.type !== 'range';
      if (event.defaultPrevented || isWriting || document.querySelector('dialog[open]')) return;
      if (event.key === 'Escape' || event.key === '0') goToOverview();
    };
    document.addEventListener('keydown', leave);
    return () => {
      document.removeEventListener('keydown', leave);
    };
  }, [goToOverview]);

  const placeText = place && placeTexts[locale][place];
  return (
    <div className={styles['world']} data-state={state} data-view="overview">
      <canvas ref={canvas} className={styles['canvas']} tabIndex={0} aria-label={text.hint} />
      <div className={styles['instrument']}>
        <MapInstrument
          ref={instrument}
          place={place}
          steering={() => world.current?.steering}
          isAway={isAway}
          onPlace={open}
          onOverview={goToOverview}
        />
      </div>
      <WorldCard
        ref={card}
        title={placeText ? placeText.name : text.title}
        isFolded={isFolded}
        onFold={setIsFolded}
        footer={place && tour?.includes(place) ? <TourBar stops={tour} place={place} /> : null}
      >
        {placeText ? (
          <>
            {placeText.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {placeText.links ? (
              <ul>
                {placeText.links.map((link) => (
                  <li key={link.href}>
                    <ExternalLink href={link.href}>{link.label}</ExternalLink>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : (
          <>
            <p>{text.lead}</p>
            <p className="note" aria-live="polite">
              {state === 'failed' ? text.failed : null}
              {state === 'loading' || state === 'ready' ? text.loading(percent) : null}
              {state === 'complete' ? (
                <>
                  <span className={styles['withMouse']}>{text.hint}</span>
                  <span className={styles['withFinger']}>{text.hintTouch}</span>
                </>
              ) : null}
            </p>
            <nav aria-label={text.tour.name} className={styles['tours']}>
              {(['career', 'best'] as const).map((name) => (
                <Link
                  key={name}
                  to="/$locale/world/{-$place}"
                  params={{ locale, place: tours[name][0] }}
                  search={{ tour: writeTour(tours[name]) }}
                  resetScroll={false}
                >
                  {text.tour[name]}
                  <LineIcon name="arrow" />
                </Link>
              ))}
            </nav>
          </>
        )}
        <nav aria-label={text.places} className={styles['places']}>
          <h2>{text.places}</h2>
          <ul>
            <li>
              <Link
                to="/$locale/world/{-$place}"
                params={wholeMap(locale)}
                search={{}}
                activeOptions={{ exact: true }}
                resetScroll={false}
                onClick={() => {
                  world.current?.goToOverview();
                }}
              >
                {text.overview}
              </Link>
            </li>
            {placeIds.map((id) => (
              <li key={id}>
                <Link
                  to="/$locale/world/{-$place}"
                  params={{ locale, place: id }}
                  search={{}}
                  resetScroll={false}
                >
                  {placeTexts[locale][id].name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </WorldCard>
    </div>
  );
}
