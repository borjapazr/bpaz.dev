import type { ArticleSummary } from '@bpaz/content';
import { placeIds, type SecretId } from '@bpaz/contracts';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import { MapCredits } from '../../shared/ui/MapCredits.tsx';
import { Credential } from './Credential.tsx';
import { Drawer } from './Drawer.tsx';
import { PlacesByZone } from './PlaceTags.tsx';
import { SecretsNotebook } from './SecretsNotebook.tsx';
import { ArticlesAfloat } from './SightText.tsx';

import styles from './WorldPage.module.css';

interface AllThereIsProps {
  /** The secrets that this visitor knows. */
  readonly found: readonly SecretId[];
  readonly articles: readonly ArticleSummary[];
  /** Without one, the places in writing are the map: they go first, and open. */
  readonly hasMap: boolean;
}

/** The second half of the card of the whole map: what they carry with them, and every place there is. */
export function AllThereIs({ found, articles, hasMap }: AllThereIsProps) {
  const { buoys, places } = useSiteText().world;
  const everyPlace = (
    <Drawer title={places} count={String(placeIds.length)} isOpen={!hasMap}>
      <PlacesByZone />
    </Drawer>
  );
  return (
    <>
      {hasMap ? null : everyPlace}
      <Credential />
      <SecretsNotebook found={found} />
      {articles.length > 0 ? (
        <Drawer title={buoys.title} count={String(articles.length)}>
          <ArticlesAfloat articles={articles} />
        </Drawer>
      ) : null}
      {hasMap ? everyPlace : null}
      <MapCredits className={styles['credits']} />
    </>
  );
}
