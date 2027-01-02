import { type ArticleSummary, type VisitStep, visitTexts } from '@bpaz/content';
import { type MomentOfDay, type PlaceId, type WeatherId } from '@bpaz/contracts';
import { Link, useHydrated, useNavigate } from '@tanstack/react-router';
import { useCallback, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';
import { onPhone } from '../../shared/ui/on-phone.ts';
import { Builders } from './Builders.tsx';
import { CardText } from './CardText.tsx';
import { Instruments } from './Instruments.tsx';
import { LoadingSign } from './LoadingSign.tsx';
import { LostSign } from './LostSign.tsx';
import { NamePlate } from './NamePlate.tsx';
import { Parchment } from './Parchment.tsx';
import type { Sight } from './sight.ts';
import { titleOf } from './title-of.ts';
import { TourBar } from './TourBar.tsx';
import { useInvitation } from './use-invitation.ts';
import { useMapWishes } from './use-map-wishes.ts';
import { useMap } from './use-map.ts';
import { useOldCode } from './use-old-code.ts';
import { useLookingAt, useSecrets } from './use-secrets.ts';
import { useStagedSky } from './use-staged-sky.ts';
import { useWays } from './use-ways.ts';
import { useWholeScreen } from './use-whole-screen.ts';
import { VisitBar } from './VisitBar.tsx';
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

/** From a place to the whole map. */
function WayBack({ onBack }: Readonly<{ onBack: () => void }>) {
  const locale = useLocale();
  const { overview } = useSiteText().world;
  return (
    <Link
      to="/$locale/world/{-$place}"
      params={wholeMap(locale)}
      search={{}}
      resetScroll={false}
      aria-label={overview}
      title={overview}
      onClick={onBack}
    >
      <LineIcon name="back" />
    </Link>
  );
}

/**
 * The world, with its text. The text is in the HTML from the start; the 3D arrives on top of it,
 * by layers, and nothing is lost if it never does.
 */
// What is left here only puts pieces in their place: each branch is one of them that is there, or is not
// oxlint-disable-next-line react-doctor/no-high-complexity-react-function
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
  const place = sight?.kind === 'place' ? sight.id : undefined;
  const secret = sight?.kind === 'secret' ? sight.id : null;
  const festival = sight?.kind === 'festival' ? sight.id : undefined;
  useWholeScreen();
  /** What they have done with the card. Until then it is as it suits the screen. */
  const [folded, setIsFolded] = useState<boolean | null>(null);
  const isHydrated = useHydrated();
  const isTheirFirstTime = useInvitation();
  /** From another page of the site. Who opens the address of a place has come to read it. */
  const [comesFromInside] = useState(isHydrated);

  const unfold = useCallback(() => {
    setIsFolded(false);
  }, []);
  const { open, paused, resume } = useWays(place, visit, unfold);
  const { found, tell } = useSecrets();
  /** Who comes for a place reads while the map arrives. The card of the whole country has nothing to say until then. */
  const hasSomethingToRead = sight !== null || visit !== null || isVisitOver;
  /** Who has begun with the card of a place finds the next one open too. */
  const [comesForTheMap] = useState(!hasSomethingToRead);
  const map = useMap(sight, articles, text.hint, {
    onPlace: open,
    onArticle: (slug) => {
      void navigate({ to: '/$locale/writing/$slug', params: { locale, slug } });
    },
    onSecret: tell,
    // On a phone the card has half of the screen, and now the map needs it
    onExplore: () => {
      if (onPhone()) setIsFolded(true);
    },
  });
  const { refs, world, state, isHere, sky, isAway, isBuilding, wasBuilt, skip } = map;
  const hasNoMap = state === 'failed';
  // Without a map, what they need first is every place in writing, and not somebody who shows them around it
  const isInvited = isTheirFirstTime && !sight && !isVisitOver && !hasNoMap;
  // On a phone it takes half of the screen. Who has already been here comes to see the map, and it is one touch away.
  // Without a map, it is all there is
  const isJustTheMap = comesForTheMap && !hasSomethingToRead && !isInvited && !hasNoMap;
  const isFolded = folded ?? (isHydrated && isJustTheMap && onPhone());

  const openOldCode = useCallback(() => {
    world.current?.celebrate();
    if (tell('konami', 0)) world.current?.chime();
  }, [tell, world]);
  useOldCode(openOldCode);
  const goToOverview = useCallback(() => {
    world.current?.goToOverview();
    if (sight) open(undefined);
  }, [open, sight, world]);

  const isShort = isInvited || isVisitOver || visit !== null || secret !== null;
  useLookingAt(isHere ? secret : null);
  const chooseSky = useStagedSky(world, {
    isHere,
    isVisit: visit !== null,
    secret,
    isFestival: festival !== undefined,
    moment,
    weather,
  });
  useMapWishes({
    world,
    isDrawn: isHere,
    sky,
    secretsFound: found.length,
    chooseSky,
    goToOverview,
  });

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
      {/* The canvas is not of this page: it is the same one in every visit */}
      <div ref={refs.frame} className={styles['frame']} />
      <NamePlate ref={refs.plate} articles={articles} />
      {isBuilding ? (
        <Builders ref={refs.builders} onSkip={state === 'loading' ? null : skip} />
      ) : null}
      <Instruments
        ref={refs.instrument}
        world={world}
        place={place}
        festival={festival}
        sky={sky}
        isAway={isAway}
        onPlace={open}
        onOverview={goToOverview}
        onSky={chooseSky}
      />
      <WorldCard
        ref={refs.card}
        title={isVisitOver ? visitTexts[locale].end.title : titleOf(sight, locale)}
        isFolded={isFolded}
        onFold={setIsFolded}
        isShort={isShort || !sight}
        back={
          sight && !visit ? (
            <WayBack
              onBack={() => {
                world.current?.goToOverview();
              }}
            />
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
        <CardText
          sight={sight}
          articles={articles}
          visit={visit}
          isVisitOver={isVisitOver}
          isOnTour={tour !== null}
          found={found}
          map={map}
          isInvited={isInvited}
          paused={paused}
          onResume={resume}
        />
      </WorldCard>
      {/* After the card: on a phone they ask where it is, and it has to have its place before */}
      {state === 'lost' || hasNoMap ? null : <LoadingSign isOver={state !== 'loading'} />}
      {state === 'lost' ? <LostSign onOpen={map.openAgain} /> : null}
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
