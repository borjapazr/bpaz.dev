import { type ArticleSummary, profile } from '@bpaz/content';
import type { PlaceId, SecretId } from '@bpaz/contracts';
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';

import { again } from '../../shared/stage/again.ts';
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
import type { SkyNow } from '../scene/hours.ts';
import type { World, WorldState } from '../scene/world.ts';
import type { BuildersHandle } from './Builders.tsx';
import { coverOf } from './cover-of.ts';
import { hourOf } from './hour-of.ts';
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
  { onPlace, onArticle, onSecret, onExplore }: MapCalls,
) {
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
  /** How many times the map has been built. Each one needs a new canvas. */
  const [builds, setBuilds] = useState(0);
  const pressPlace = useEffectEvent(onPlace);
  const pressArticle = useEffectEvent(onArticle);
  const findSecret = useEffectEvent(onSecret);
  const explore = useEffectEvent(onExplore);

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
      // Three.js and the scene are downloaded only by who enters the world. What is asked after it is what may have
      // changed meanwhile, so it cannot be asked before
      // oxlint-disable-next-line react-doctor/async-defer-await
      const code = await bringTheCode();
      if (!code || left || !canvas.current) return;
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
        canvas: canvas.current,
        goal,
        buoys: afloat,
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
    setBuilds((before) => before + 1);
  }, []);

  return {
    refs: { canvas, card, instrument, builders, plate },
    world,
    state,
    /** There is something to look at. */
    isHere: state === 'ready' || state === 'complete',
    sky,
    isAway,
    isBuilding,
    wasBuilt,
    builds,
    skip,
    buildAgain,
  };
}
