import { type ArticleSummary, profile } from '@bpaz/content';
import type { PlaceId, SecretId } from '@bpaz/contracts';
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';

import { again } from '../../shared/stage/again.ts';
import { ear } from '../../shared/stage/ear.ts';
import { entranceMemory } from '../../shared/stage/entrance-memory.ts';
import { farewell } from '../../shared/stage/farewell.ts';
import { lookForNewerVersion } from '../../shared/stage/newer-version.ts';
import { soundSwitch } from '../../shared/stage/sound-switch.ts';
import { stageCover } from '../../shared/stage/stage-cover.ts';
import { stageDrawing } from '../../shared/stage/stage-drawing.ts';
import { currentTheme } from '../../shared/theme/theme.ts';
import { launch } from '../domain/life/buoys.ts';
import { scoreOf } from '../domain/stage.ts';
import { insist } from '../insist.ts';
import type { Whereabouts } from '../scene/run-world.ts';
import type { SkyNow } from '../scene/sky/hours.ts';
import type { World, WorldState } from '../scene/world.ts';
import type { BuildersHandle } from './Builders.tsx';
import { canvases } from './canvases.ts';
import { coverOf } from './cover-of.ts';
import { hourOf } from './hour-of.ts';
import { mapHealth } from './map-health.ts';
import type { InstrumentHandle } from './MapInstrument.tsx';
import { visitMemory } from './memories.ts';
import type { NamePlateHandle } from './NamePlate.tsx';
import { setProgress } from './progress.ts';
import { goalOf, nameOf, type Sight } from './sight.ts';

const askForTheCode = () => import('../scene/run-world.ts');
/**
 * If it does not come, a new version may have gone out, and then the page comes back with it and here there is nothing
 * else to do: null. If not it is the network, and one insists.
 */
async function bringTheCode() {
  try {
    return await askForTheCode();
  } catch {
    return (await lookForNewerVersion()) ? null : insist(askForTheCode);
  }
}

/** The page is on the screen. Behind another app there is no card for anybody. */
const whenSeen = async (): Promise<void> =>
  new Promise((resolve) => {
    if (!document.hidden) {
      resolve();
      return;
    }
    const look = (): void => {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', look);
      resolve();
    };
    document.addEventListener('visibilitychange', look);
  });

/** One of the times that the map is made. */
interface Build {
  /** Somebody wants to see it being built once more. */
  readonly isAgain: boolean;
  /** Where they were when the card was taken away. */
  readonly were: Whereabouts | null;
  /** Null for the first one: nobody has asked yet how it went the last time. */
  readonly isLight: boolean | null;
}
const first: Build = { isAgain: false, were: null, isLight: null };

interface MapCalls {
  /** They have pressed a place. */
  readonly onPlace: (id: PlaceId) => void;
  readonly onArticle: (slug: string) => void;
  /** Says whether it is the first time that they find it. */
  readonly onSecret: (secret: SecretId, saying: number) => boolean;
  /** They are walking around by themselves, or looking at something that moves. */
  readonly onExplore: () => void;
}

/**
 * The 3D map of the page: it arrives, is built, goes where the page says and tells what is pressed on it. It outlives
 * each change of address and of language. The page only has to put its pieces in their place.
 */
export function useMap(
  sight: Sight | null,
  articles: readonly ArticleSummary[],
  /** What it is and how it is moved, for who cannot see it. */
  hint: string,
  { onPlace, onArticle, onSecret, onExplore }: MapCalls,
) {
  /** Where the canvas goes. */
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLElement>(null);
  const instrument = useRef<InstrumentHandle>(null);
  const builders = useRef<BuildersHandle>(null);
  const plate = useRef<NamePlateHandle>(null);
  const world = useRef<World | null>(null);
  const [state, setState] = useState<WorldState>('loading');
  const [isAway, setIsAway] = useState(sight !== null);
  const [afloat] = useState(() => launch(articles, new Date()));
  /** What the page asks for now. When it wakes up, it may not know yet what its address says. */
  const wanted = useRef(sight);
  const [isBuilding, setIsBuilding] = useState(false);
  const [wasBuilt, setWasBuilt] = useState(false);
  const [sky, setSky] = useState<SkyNow | null>(null);
  const [build, setBuild] = useState(first);
  const pressPlace = useEffectEvent(onPlace);
  const pressArticle = useEffectEvent(onArticle);
  const findSecret = useEffectEvent(onSecret);
  const explore = useEffectEvent(onExplore);
  const label = useEffectEvent((paper: HTMLCanvasElement) => {
    paper.setAttribute('aria-label', hint);
  });

  useLayoutEffect(() => {
    let left = false;
    const letters = farewell.take();
    const { dataset } = document.documentElement;
    const { isAgain, were } = build;
    const wayBack = build.isLight === null ? mapHealth.begin() : 'as-it-was';
    const isLight = build.isLight ?? wayBack === 'lighter';
    const paper = canvases.take(isLight);
    canvas.current = paper;
    label(paper);
    frame.current?.append(paper);
    const isBuilt =
      were !== null ||
      wayBack === 'when-asked' ||
      (!isAgain && (wanted.current !== null || !entranceMemory.isDue()));
    if (isBuilt) delete dataset['entrance'];
    else {
      dataset['entrance'] = 'playing';
      setIsBuilding(true);
      setWasBuilt(true);
    }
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
    /** The system has taken the card. It is where they were, asking for less, or it waits until somebody asks for it. */
    async function comeBack(whereabouts: Whereabouts): Promise<void> {
      const how = mapHealth.lost(!document.hidden);
      stageCover.set(false);
      if (how === 'when-asked') {
        setState('lost');
        return;
      }
      setState('loading');
      await whenSeen();
      if (left) return;
      setBuild({ isAgain: false, were: whereabouts, isLight: isLight || how === 'lighter' });
    }
    async function enter(): Promise<void> {
      if (wayBack === 'when-asked') {
        setState('lost');
        return;
      }
      // Three.js and the scene are downloaded only by who enters the world. What is asked after it is what may have
      // changed meanwhile, so it cannot be asked before
      // oxlint-disable-next-line react-doctor/async-defer-await
      const code = await bringTheCode();
      if (!code || left) return;
      const goal = isAgain ? undefined : goalOf(wanted.current, afloat);
      const isThere = isBuilt || goal !== undefined;
      if (isThere && !isBuilt) {
        // It was going to be built, and it turns out that somebody comes to see something
        delete dataset['entrance'];
        putAwayLetters();
        setIsBuilding(false);
        setWasBuilt(false);
      }
      world.current = code.runWorld({
        canvas: paper,
        goal,
        were,
        isLight,
        buoys: afloat,
        onLost: (whereabouts) => {
          onBuilt();
          void comeBack(whereabouts);
        },
        onProgress: setProgress,
        onPlace: (id) => {
          pressPlace(id);
        },
        onBuoy: (buoy) => {
          pressArticle(buoy.article);
        },
        onNetwork: (network) => {
          window.open(profile.profiles[network], '_blank', 'noopener');
        },
        onSecret: (secret, saying) => {
          const isNew = findSecret(secret, saying);
          // A scene has its own music. For the rest, one sound that says that it has been found, and only once
          if (isNew && !scoreOf[secret]) world.current?.chime();
        },
        // On a phone the card has half of the screen, and now the map needs it
        onExplore: () => {
          explore();
        },
        onWatch: () => {
          explore();
        },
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
          // The next map begins from nothing, and not from the end of this one
          if (next === 'complete') setProgress(0);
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
    const stopWatching = mapHealth.watch();
    void (async () => {
      try {
        await enter();
      } catch (error) {
        const comesBack = await lookForNewerVersion();
        if (left || comesBack) return;
        console.warn('The map cannot be opened', error);
        setState('failed');
        onBuilt();
      }
    })();
    return () => {
      left = true;
      stopWatching();
      farewell.leave(letters);
      if (world.current) {
        world.current.stop();
        canvases.keep(paper, isLight);
        world.current = null;
      }
      paper.remove();
      delete dataset['entrance'];
      stageCover.set(false);
      setProgress(0);
    };
  }, [afloat, build]);

  /** The canvas is not of React, and nobody else tells it that the language has changed. */
  useLayoutEffect(() => {
    canvas.current?.setAttribute('aria-label', hint);
  }, [hint]);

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
    () => () => {
      ear.close();
    },
    [],
  );

  // It gives back how to stop listening to the switch. What it calls is the ear of the map, and not a subscription
  // oxlint-disable-next-line react-doctor/effect-needs-cleanup
  useEffect(
    () =>
      soundSwitch.subscribe(() => {
        world.current?.listen(soundSwitch.isOn);
      }),
    [],
  );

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

  /** Whoever is in a hurry sees it finished. */
  const skip = useCallback(() => {
    world.current?.skip();
    canvas.current?.focus();
  }, []);
  const buildAgain = useCallback(() => {
    setState('loading');
    setBuild(({ isLight }) => ({ isAgain: true, were: null, isLight }));
  }, []);
  /** Somebody asks for the map that did not fit. */
  const openAgain = useCallback(() => {
    setState('loading');
    setBuild({ isAgain: false, were: null, isLight: true });
  }, []);

  return {
    refs: { frame, card, instrument, builders, plate },
    world,
    state,
    /** There is something to look at. */
    isHere: state === 'ready' || state === 'complete',
    sky,
    isAway,
    isBuilding,
    wasBuilt,
    skip,
    buildAgain,
    openAgain,
  };
}
