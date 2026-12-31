import type { ArticleSummary, VisitStep, VisitStop } from '@bpaz/content';
import type { SecretId } from '@bpaz/contracts';

import type { WorldState } from '../scene/world.ts';
import { AboutSight } from './AboutSight.tsx';
import { AllThereIs } from './AllThereIs.tsx';
import type { Sight } from './sight.ts';
import { EndOfVisit, StopText } from './VisitText.tsx';
import { WholeMapText } from './WholeMapText.tsx';

interface CardTextProps {
  readonly sight: Sight | null;
  readonly articles: readonly ArticleSummary[];
  readonly visit: VisitStep | null;
  readonly isVisitOver: boolean;
  readonly isOnTour: boolean;
  /** The secrets that this visitor knows. */
  readonly found: readonly SecretId[];
  readonly map: Readonly<{ state: WorldState; buildAgain: () => void }>;
  readonly isInvited: boolean;
  readonly paused: VisitStop | null;
  readonly onResume: () => void;
}

/** What the card of the world says: of the visit, of its end, of what they are looking at or of the whole map. */
export function CardText({
  sight,
  articles,
  visit,
  isVisitOver,
  isOnTour,
  found,
  map,
  isInvited,
  paused,
  onResume,
}: CardTextProps) {
  if (visit) return <StopText stop={visit.place} />;
  if (isVisitOver) return <EndOfVisit />;
  if (sight) return <AboutSight sight={sight} articles={articles} isShort={isOnTour} />;
  return (
    <>
      <WholeMapText
        state={map.state}
        isInvited={isInvited}
        paused={paused}
        onResume={onResume}
        onBuildAgain={map.buildAgain}
      />
      {isInvited ? null : (
        <AllThereIs found={found} articles={articles} hasMap={map.state !== 'failed'} />
      )}
    </>
  );
}
