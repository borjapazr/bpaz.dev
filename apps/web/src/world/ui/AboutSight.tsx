import type { ArticleSummary } from '@bpaz/content';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import { Drawer } from './Drawer.tsx';
import { PlacesNear } from './PlaceTags.tsx';
import type { Sight } from './sight.ts';
import { ArticlesAfloat, SightText } from './SightText.tsx';

interface AboutSightProps {
  readonly sight: Sight;
  readonly articles: readonly ArticleSummary[];
  /** They are on their way somewhere else, so nothing else is offered. */
  readonly isShort: boolean;
}

/** What the card says of what they are looking at. Who is somewhere is told what else is near, and not everything. */
export function AboutSight({ sight, articles, isShort }: AboutSightProps) {
  const { buoys } = useSiteText().world;
  return (
    <>
      <SightText sight={sight} articles={articles} />
      {sight.kind === 'place' && !isShort ? <PlacesNear place={sight.id} /> : null}
      {sight.kind === 'article' && articles.length > 1 ? (
        <Drawer title={buoys.others} count={String(articles.length - 1)}>
          <ArticlesAfloat articles={articles.filter(({ slug }) => slug !== sight.id)} />
        </Drawer>
      ) : null}
    </>
  );
}
