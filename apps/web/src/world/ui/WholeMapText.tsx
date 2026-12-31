import { firstStop, parchmentTexts, type VisitStop, visitStops, visitTexts } from '@bpaz/content';
import { guidedTour } from '@bpaz/contracts';
import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';
import type { WorldState } from '../scene/world.ts';
import { visitMemory } from './memories.ts';
import { useProgress } from './progress.ts';
import { Invitation } from './VisitText.tsx';

import styles from './WorldPage.module.css';

/** How the map is going, and how it is moved once it is here. */
function MapNote({ state }: Readonly<{ state: WorldState }>) {
  const { words } = useProgress();
  const { world: text } = useSiteText();
  return (
    <p className="note" aria-live="polite">
      {state === 'failed' ? text.failed : null}
      {/* Until there is a map it is said by its sign, and only once */}
      {state === 'ready' ? words : null}
      {state === 'complete' ? (
        <>
          <span className={styles['withMouse']}>{text.hint}</span>
          <span className={styles['withFinger']}>{text.hintTouch}</span>
        </>
      ) : null}
    </p>
  );
}

interface WholeMapTextProps {
  readonly state: WorldState;
  /** It is their first time, and nobody has offered to show them around. */
  readonly isInvited: boolean;
  /** Where they left the guided visit, to look at something else. */
  readonly paused: VisitStop | null;
  readonly onResume: () => void;
  readonly onBuildAgain: () => void;
}

/** What the card says when nobody has chosen anything: what this is, and the ways to begin. */
export function WholeMapText({
  state,
  isInvited,
  paused,
  onResume,
  onBuildAgain,
}: WholeMapTextProps) {
  const locale = useLocale();
  const { world: text } = useSiteText();
  const guided = visitTexts[locale];
  const note = <MapNote state={state} />;
  if (isInvited)
    return (
      <>
        <p className={styles['lead']}>{text.lead}</p>
        <Invitation
          onAnswer={() => {
            visitMemory.add('offered');
          }}
        />
        {note}
      </>
    );
  return (
    <>
      <p>{text.lead}</p>
      {note}
      <nav aria-label={guided.name} className={styles['tours']}>
        <Link
          to="/$locale/world/{-$place}"
          params={{ locale, place: paused ?? firstStop }}
          search={{ tour: guidedTour }}
          resetScroll={false}
          onClick={onResume}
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
          <button type="button" className={styles['howItIsBuilt']} onClick={onBuildAgain}>
            {text.entrance.again}
            <LineIcon name="again" />
          </button>
        ) : null}
      </nav>
    </>
  );
}
