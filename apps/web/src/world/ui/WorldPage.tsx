import {
  type ArticleSummary,
  firstStop,
  parchmentTexts,
  type VisitStep,
  type VisitStop,
  visitStops,
  visitTexts,
  profile,
} from '@bpaz/content';
import {
  guidedTour,
  type MomentOfDay,
  type PlaceId,
  placeIds,
  type WeatherId,
} from '@bpaz/contracts';
import { Link, useHydrated, useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { again } from '../../shared/stage/again.ts';
import { entranceMemory } from '../../shared/stage/entrance-memory.ts';
import { farewell } from '../../shared/stage/farewell.ts';
import { mapRemote, type MapState, type MapWish } from '../../shared/stage/map-remote.ts';
import { soundSwitch } from '../../shared/stage/sound-switch.ts';
import { stageCover } from '../../shared/stage/stage-cover.ts';
import { stageDrawing } from '../../shared/stage/stage-drawing.ts';
import { currentTheme, type Theme } from '../../shared/theme/theme.ts';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';
import { MapCredits } from '../../shared/ui/MapCredits.tsx';
import { onPhone } from '../../shared/ui/on-phone.ts';
import { launch } from '../domain/life/buoys.ts';
import type { SkyNow } from '../scene/hours.ts';
import type { World, WorldState } from '../scene/run-world.ts';
import { Builders, type BuildersHandle } from './Builders.tsx';
import { coverOf } from './cover-of.ts';
import { Credential } from './Credential.tsx';
import { Drawer } from './Drawer.tsx';
import { LoadingSign, progressIn } from './LoadingSign.tsx';
import { type InstrumentHandle, MapInstrument } from './MapInstrument.tsx';
import { secretsMemory, visitMemory } from './memories.ts';
import { useMemory } from './memory.ts';
import { moveMap } from './move-map.ts';
import { NamePlate, type NamePlateHandle } from './NamePlate.tsx';
import { Parchment } from './Parchment.tsx';
import { PlacesByZone, PlacesNear } from './PlaceTags.tsx';
import { SecretsNotebook } from './SecretsNotebook.tsx';
import { goalOf, nameOf, type Sight } from './sight.ts';
import { ArticlesAfloat, SightText, titleOf } from './SightText.tsx';
import { SkyClock } from './SkyClock.tsx';
import { TourBar } from './TourBar.tsx';
import { useOldCode } from './use-old-code.ts';
import { useSecrets } from './use-secrets.ts';
import { VisitBar } from './VisitBar.tsx';
import { EndOfVisit, Invitation, StopText } from './VisitText.tsx';
import { WorldCard } from './WorldCard.tsx';

import styles from './WorldPage.module.css';

interface WorldPageProps {
  readonly sight: Sight | null;
  /** Each one is a buoy. */
  readonly articles: readonly ArticleSummary[];
  /** The stops of the tour that the visitor is following, if there is one. */
  readonly tour: readonly PlaceId[] | null;
  /** The stop of the guided visit where they are. */
  readonly visit: VisitStep | null;
  readonly isVisitOver: boolean;
  readonly isParchmentOpen: boolean;
  /** A sky that somebody has asked for in the address. */
  readonly moment: MomentOfDay | undefined;
  readonly weather: WeatherId | undefined;
}

/** How long somebody has to be looking at a secret for it to be theirs, in milliseconds. */
const timeToSee = 5000;

/** The middle of the day and of the night: what each theme of the page asks for. */
const hourOf = (theme: Theme) => (theme === 'dark' ? 23 : 13);

/**
 * The world, with its text. The text is in the HTML from the start; the 3D arrives on top of it,
 * by layers, and nothing is lost if it never does.
 */
export function WorldPage({
  sight,
  articles,
  tour,
  visit,
  isVisitOver,
  isParchmentOpen,
  moment,
  weather,
}: WorldPageProps) {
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
  const place = sight?.kind === 'place' ? sight.id : undefined;
  const [isAway, setIsAway] = useState(sight !== null);
  const [afloat] = useState(() => launch(articles, new Date()));
  /** What the page asks for now. When it wakes up, it may not know yet what its address says. */
  const wanted = useRef(sight);
  const [isBuilding, setIsBuilding] = useState(false);
  const [sky, setSky] = useState<SkyNow | null>(null);
  const builders = useRef<BuildersHandle>(null);
  const plate = useRef<NamePlateHandle>(null);
  /** How many times the map has been built. Each one needs a new canvas. */
  const [builds, setBuilds] = useState(0);
  /** Where they left the guided visit, to look at something else. */
  const [paused, setPaused] = useState<VisitStop | null>(null);
  const isHydrated = useHydrated();
  const wasOffered = useMemory(visitMemory).length > 0;
  const isInvited = isHydrated && !wasOffered && !sight && !isVisitOver;
  const [wasBuilt, setWasBuilt] = useState(false);
  /** From another page of the site. Who opens the address of a place has come to read it. */
  const [comesFromInside] = useState(isHydrated);

  const open = useCallback(
    (id: PlaceId | undefined) => {
      setIsFolded(false);
      // They are there, and have gone for a walk: the address does not change, and the camera comes back
      if (id !== undefined && id === place) again.ask();
      if (visit) setPaused(visit.place);
      void navigate({
        to: '/$locale/world/{-$place}',
        params: id ? { locale, place: id } : wholeMap(locale),
        search: {},
        resetScroll: false,
      });
    },
    [locale, navigate, place, visit],
  );
  const read = useCallback(
    (slug: string | null) => {
      void navigate(
        slug
          ? { to: '/$locale/writing/$slug', params: { locale, slug } }
          : { to: '/$locale/writing', params: { locale } },
      );
    },
    [locale, navigate],
  );
  // The world outlives the change of language, and always has to call the last ones
  const { found, tell } = useSecrets();
  const openOldCode = useCallback(() => {
    world.current?.celebrate();
    tell('konami', 0);
    world.current?.sing('konami');
  }, [tell]);
  useOldCode(openOldCode);
  const last = useRef({ open, read, tell });
  useEffect(() => {
    last.current = { open, read, tell };
  }, [open, read, tell]);

  const skip = useCallback(() => {
    world.current?.skip();
    canvas.current?.focus();
  }, []);

  const goToOverview = useCallback(() => {
    world.current?.goToOverview();
    if (sight) open(undefined);
  }, [open, sight]);

  useLayoutEffect(() => {
    let left = false;
    const letters = farewell.take();
    const { dataset } = document.documentElement;
    const isAgain = builds > 0;
    const isBuilt = !isAgain && (wanted.current !== null || !entranceMemory.isDue());
    if (isBuilt) delete dataset['entrance'];
    else {
      dataset['entrance'] = 'playing';
      setIsBuilding(true);
      setWasBuilt(true);
    }
    const foldOnPhone = () => {
      if (onPhone()) setIsFolded(true);
    };
    const putAwayLetters = () => {
      for (const { element } of letters) element.remove();
    };
    if (isBuilt) putAwayLetters();
    function onBuilt(): void {
      delete dataset['entrance'];
      putAwayLetters();
      setIsBuilding(false);
      stageCover.set(true);
      entranceMemory.keep();
    }
    async function enter(): Promise<void> {
      // Three.js and the scene are downloaded only by who enters the world
      const { runWorld } = await import('../scene/run-world.ts');
      if (left || !canvas.current) return;
      const goal = isAgain ? undefined : goalOf(wanted.current, afloat);
      const isThere = isBuilt || goal !== undefined;
      if (isThere && !isBuilt) {
        // It was going to be built, and it turns out that somebody comes to see something
        delete dataset['entrance'];
        putAwayLetters();
        setIsBuilding(false);
        setWasBuilt(false);
      }
      world.current = runWorld({
        canvas: canvas.current,
        goal,
        buoys: afloat,
        onProgress: setPercent,
        onPlace: (id) => {
          last.current.open(id);
        },
        onBuoy: (buoy) => {
          last.current.read(buoy.article);
        },
        onNetwork: (network) => {
          window.open(profile.profiles[network], '_blank', 'noopener');
        },
        onSecret: (secret, saying) => {
          last.current.tell(secret, saying);
          world.current?.sing(secret);
        },
        // On a phone the card has half of the screen, and now the map needs it
        onExplore: foldOnPhone,
        onWatch: foldOnPhone,
        onView: (view, away) => {
          instrument.current?.show(view);
          setIsAway(away);
        },
        onPlate: (next) => {
          plate.current?.show(next);
        },
        onSky: setSky,
        onState: (next) => {
          setState(next);
          if (next === 'failed') onBuilt();
          // Not before: on a slow network it would take its turn from the map
          if (next === 'complete' && soundSwitch.isOn) world.current?.listen(true);
          // While they build, the drawing is still behind
          stageCover.set(isThere && (next === 'ready' || next === 'complete'));
        },
        building: isThere
          ? null
          : {
              hour: hourOf(currentTheme()),
              drawing: stageDrawing,
              letters,
              onBuilders: (poses, flight) => {
                builders.current?.show(poses);
                for (const [index, { element }] of letters.entries()) {
                  const { x = 0, y = 0, turn = 0, scale = 1, opacity = 0 } = flight[index] ?? {};
                  element.style.transform = `translate(${x}px, ${y}px) rotate(${turn}rad) scale(${scale})`;
                  element.style.opacity = String(opacity);
                }
              },
              onBuilt,
            },
      });
      if (card.current) world.current.cover(coverOf(card.current));
    }
    void enter();
    return () => {
      left = true;
      farewell.leave(letters);
      world.current?.stop();
      world.current = null;
      delete dataset['entrance'];
      stageCover.set(false);
    };
  }, [afloat, builds]);

  /** Where the camera was last sent. */
  const sentTo = useRef<string | null>(null);
  useEffect(() => {
    wanted.current = sight;
    // The page is told more than once about the same place, when its data arrive again. The camera goes only once: the
    // second flight began in the middle of the first one, and whoever hides there began again too
    const name = nameOf(sight);
    if (name === sentTo.current) return;
    sentTo.current = name;
    // Who has already gone somewhere knows how this works
    if (sight) visitMemory.add('offered');
    world.current?.goTo(goalOf(sight, afloat));
  }, [afloat, sight]);

  useEffect(
    () =>
      again.subscribe(() => {
        world.current?.goTo(goalOf(wanted.current, afloat));
      }),
    [afloat],
  );

  useEffect(
    () =>
      soundSwitch.subscribe(() => {
        world.current?.listen(soundSwitch.isOn);
      }),
    [],
  );

  const isDrawn = state === 'ready' || state === 'complete';
  const lookAtTheMap = useEffectEvent((): MapState | null =>
    sky
      ? {
          hour: `${String(Math.floor(sky.hour)).padStart(2, '0')}:${String(Math.floor((sky.hour % 1) * 60)).padStart(2, '0')}`,
          isNight: sky.hour < sky.daylight.rises || sky.hour > sky.daylight.sets,
          weather: sky.weather,
          secretsFound: found.length,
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

  const guided = visitTexts[locale];
  const note = (
    <p className="note" aria-live="polite">
      {state === 'failed' ? text.failed : null}
      {/* Until there is a map it is said by its sign, and only once */}
      {state === 'ready' ? progressIn(text, percent) : null}
      {state === 'complete' ? (
        <>
          <span className={styles['withMouse']}>{text.hint}</span>
          <span className={styles['withFinger']}>{text.hintTouch}</span>
        </>
      ) : null}
    </p>
  );
  /** Who comes for a place reads while the map arrives. The card of the whole country has nothing to say until then. */
  const hasSomethingToRead = sight !== null || visit !== null || isVisitOver;
  const isShort = isInvited || isVisitOver || visit !== null || sight?.kind === 'secret';
  const isHere = state === 'ready' || state === 'complete';
  useEffect(() => {
    if (!isHere || (!moment && !weather)) return;
    world.current?.chooseSky({
      ...(moment ? { moment } : {}),
      ...(weather ? { weather } : {}),
    });
  }, [isHere, moment, weather]);

  const isStaged = visit !== null || sight?.kind === 'secret';
  // Who is taken there from the parchment and stays to look has found it too. It is written down when they go:
  // if they press it before, Jen has something to say
  const shownSecret = isHere && sight?.kind === 'secret' ? sight.id : null;
  useEffect(() => {
    if (!shownSecret) return;
    const since = performance.now();
    return () => {
      if (performance.now() - since > timeToSee) secretsMemory.add(shownSecret);
    };
  }, [shownSecret]);

  const wasStaged = useRef(false);
  useEffect(() => {
    // The visit and the secrets choose their hour. After them, the map goes back to the one that it is
    if (wasStaged.current && !isStaged) world.current?.chooseSky({ hour: null, weather: null });
    wasStaged.current = isStaged;
  }, [isStaged]);

  useEffect(() => {
    // Who asks for a dark page here is asking for the night, and the other way round
    const theme = new MutationObserver(() => {
      world.current?.chooseSky({ hour: hourOf(currentTheme()) });
    });
    theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    return () => {
      theme.disconnect();
    };
  }, []);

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
  }, [goToOverview]);

  return (
    <div
      className={styles['world']}
      data-state={state}
      data-building={isBuilding}
      data-opens={!wasBuilt}
      data-waits={comesFromInside || !hasSomethingToRead}
      data-live={isHydrated}
      data-view="stage"
    >
      <canvas
        key={builds}
        ref={canvas}
        className={styles['canvas']}
        tabIndex={0}
        aria-label={text.hint}
      />
      <NamePlate ref={plate} articles={articles} />
      {isBuilding ? <Builders ref={builders} onSkip={state === 'loading' ? null : skip} /> : null}
      <div className={styles['instrument']}>
        <MapInstrument
          ref={instrument}
          place={place}
          steering={() => world.current?.steering}
          isAway={isAway}
          onPlace={open}
          onOverview={goToOverview}
        />
        {sky ? (
          <SkyClock
            now={sky}
            festival={sight?.kind === 'festival' ? sight.id : undefined}
            onChoose={(choice) => world.current?.chooseSky(choice)}
            onNow={() => {
              world.current?.chooseSky({ hour: null, weather: null });
              if (sight?.kind === 'festival') open(undefined);
            }}
          />
        ) : null}
      </div>
      {state === 'loading' ? <LoadingSign percent={percent} /> : null}
      <WorldCard
        ref={card}
        title={isVisitOver ? guided.end.title : sight ? titleOf(sight, locale) : text.title}
        isFolded={isFolded}
        onFold={setIsFolded}
        isShort={isShort || !sight}
        back={
          sight && !visit ? (
            <Link
              to="/$locale/world/{-$place}"
              params={wholeMap(locale)}
              search={{}}
              resetScroll={false}
              aria-label={text.overview}
              title={text.overview}
              onClick={() => {
                world.current?.goToOverview();
              }}
            >
              <LineIcon name="back" />
            </Link>
          ) : null
        }
        footer={
          visit ? (
            <VisitBar step={visit} />
          ) : place && tour?.includes(place) ? (
            <TourBar stops={tour} place={place} />
          ) : null
        }
      >
        {visit ? (
          <StopText stop={visit.place} />
        ) : isVisitOver ? (
          <EndOfVisit />
        ) : sight ? (
          <SightText sight={sight} articles={articles} />
        ) : (
          <>
            <p>{text.lead}</p>
            {isInvited ? null : note}
            {isInvited ? (
              <Invitation
                onAnswer={() => {
                  visitMemory.add('offered');
                }}
              />
            ) : (
              <nav aria-label={guided.name} className={styles['tours']}>
                <Link
                  to="/$locale/world/{-$place}"
                  params={{ locale, place: paused ?? firstStop }}
                  search={{ tour: guidedTour }}
                  resetScroll={false}
                  onClick={() => {
                    setPaused(null);
                  }}
                >
                  {paused ? guided.resume : guided.again(visitStops.length)}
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
                {state === 'complete' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setState('loading');
                      setBuilds((before) => before + 1);
                    }}
                  >
                    {text.entrance.again}
                    <LineIcon name="again" />
                  </button>
                ) : null}
              </nav>
            )}
            {isInvited ? note : null}
          </>
        )}
        {sight || isShort ? null : (
          <>
            <Credential />
            <SecretsNotebook found={found} />
          </>
        )}
        {/* Who is somewhere is told what else is near, and not everything that the map has */}
        {place && !visit && !tour ? <PlacesNear place={place} /> : null}
        {sight?.kind === 'article' && articles.length > 1 ? (
          <Drawer title={text.buoys.others} count={String(articles.length - 1)}>
            <ArticlesAfloat articles={articles.filter(({ slug }) => slug !== sight.id)} />
          </Drawer>
        ) : null}
        {sight || isShort ? null : (
          <>
            {articles.length > 0 ? (
              <Drawer title={text.buoys.title} count={String(articles.length)}>
                <ArticlesAfloat articles={articles} />
              </Drawer>
            ) : null}
            <Drawer title={text.places} count={String(placeIds.length)}>
              <PlacesByZone />
            </Drawer>
            <MapCredits className={styles['credits']} />
          </>
        )}
      </WorldCard>
      {isParchmentOpen ? (
        <Parchment
          found={found}
          onClose={() => {
            open(undefined);
          }}
          onOldCode={openOldCode}
        />
      ) : null}
    </div>
  );
}
