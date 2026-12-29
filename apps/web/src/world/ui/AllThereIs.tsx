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
}

/** The second half of the card of the whole map: what they carry with them, and every place there is. */
export function AllThereIs({ found, articles }: AllThereIsProps) {
  const { buoys, places } = useSiteText().world;
  return (
    <>
      <Credential />
      <SecretsNotebook found={found} />
      {articles.length > 0 ? (
        <Drawer title={buoys.title} count={String(articles.length)}>
          <ArticlesAfloat articles={articles} />
        </Drawer>
      ) : null}
      <Drawer title={places} count={String(placeIds.length)}>
        <PlacesByZone />
      </Drawer>
      <MapCredits className={styles['credits']} />
    </>
  );
}
