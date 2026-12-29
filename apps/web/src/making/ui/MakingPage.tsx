import {
  type MakingId,
  makingIds,
  makingTexts,
  repository,
  withDocumentation,
} from '@bpaz/content';
import type { SpotId } from '@bpaz/contracts';
import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { Chapters } from '../../shared/ui/Chapters.tsx';
import { Circled } from '../../shared/ui/Circled.tsx';
import { ExternalLink } from '../../shared/ui/ExternalLink.tsx';
import { headingsOf } from '../../shared/ui/headings-of.ts';
import { ReadingPage, ReadingText } from '../../shared/ui/ReadingPage.tsx';
import { Trailer } from '../../shared/ui/Trailer.tsx';

import styles from './MakingPage.module.css';

const inTheRepository = (path: string) => `${repository}/blob/main/docs/${path}`;

/** What each chapter can show: the light it talks about, the cliffs of Blender, the antenna… */
const spots: Partial<Record<MakingId, SpotId>> = {
  drawing: 'lighthouse',
  models: 'hillfort',
  agents: 'antenna',
};

interface Props {
  /** The article with the whole story, once it is published. */
  readonly article: string | null;
}

/** How the site is made, for whoever looks under the bonnet. */
export function MakingPage({ article: slug }: Props) {
  const locale = useLocale();
  const { onThisPage } = useSiteText();
  const { title, lead, sections, article, code, story, lessons } = makingTexts[locale];
  return (
    <ReadingPage
      view="land"
      parts={{ title: onThisPage, headings: headingsOf({ ids: makingIds, sections }) }}
    >
      <article>
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
        <Trailer isFirst />
        <ReadingText>
          <Chapters
            ids={makingIds}
            sections={sections}
            spots={spots}
            write={(text) =>
              withDocumentation(text, locale).map(({ text: piece, href }) =>
                href ? (
                  <ExternalLink key={href} href={href}>
                    {piece}
                  </ExternalLink>
                ) : (
                  <Circled key={piece} of="making">
                    {piece}
                  </Circled>
                ),
              )
            }
          />
        </ReadingText>
        <ul className={styles['more']}>
          {slug === null ? null : (
            <li>
              <Link to="/$locale/writing/$slug" params={{ locale, slug }}>
                {article}
              </Link>
            </li>
          )}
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
      </article>
    </ReadingPage>
  );
}
