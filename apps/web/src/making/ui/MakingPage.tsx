import { makingIds, makingTexts, repository } from '@bpaz/content';

import { useLocale } from '../../shared/i18n/use-locale.ts';
import { ExternalLink } from '../../shared/ui/ExternalLink.tsx';
import { Sheet } from '../../shared/ui/Sheet.tsx';

import styles from './MakingPage.module.css';

const inTheRepository = (path: string) => `${repository}/blob/main/docs/${path}`;

/** How the site is made, for whoever looks under the bonnet. */
export function MakingPage() {
  const { title, lead, sections, code, story, lessons } = makingTexts[useLocale()];
  return (
    <div className={styles['making']} data-view="overview">
      <Sheet>
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
        {makingIds.map((id) => (
          <section key={id} id={id}>
            <h2>{sections[id].title}</h2>
            <p>{sections[id].text}</p>
          </section>
        ))}
        <ul>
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
      </Sheet>
    </div>
  );
}
