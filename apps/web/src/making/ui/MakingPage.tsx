import { type MakingId, makingIds, makingTexts, repository } from '@bpaz/content';
import type { SpotId } from '@bpaz/contracts';

import { useLocale } from '../../shared/i18n/use-locale.ts';
import { Chapters } from '../../shared/ui/Chapters.tsx';
import { ExternalLink } from '../../shared/ui/ExternalLink.tsx';
import { SheetPage } from '../../shared/ui/SheetPage.tsx';

import styles from './MakingPage.module.css';

const inTheRepository = (path: string) => `${repository}/blob/main/docs/${path}`;

/** What each chapter can show: the light it talks about, the cliffs of Blender, the antenna… */
const spots: Partial<Record<MakingId, SpotId>> = {
  drawing: 'lighthouse',
  models: 'hillfort',
  agents: 'antenna',
};

/** How the site is made, for whoever looks under the bonnet. */
export function MakingPage() {
  const { title, lead, sections, code, story, lessons } = makingTexts[useLocale()];
  return (
    <SheetPage view="land">
      <h1>{title}</h1>
      <p className="lead">{lead}</p>
      <Chapters ids={makingIds} sections={sections} spots={spots} />
      <ul className={styles['more']}>
        <li>
          <ExternalLink href={repository}>{code}</ExternalLink>
        </li>
        <li>
          <ExternalLink href={inTheRepository('story/how-it-was-made.md')}>{story}</ExternalLink>
        </li>
        <li>
          <ExternalLink href={inTheRepository('contributing/lessons.md')}>{lessons}</ExternalLink>
        </li>
      </ul>
    </SheetPage>
  );
}
