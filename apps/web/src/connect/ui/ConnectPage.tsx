import type { WrittenPage } from '@bpaz/content';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import { ReadingPage, ReadingText } from '../../shared/ui/ReadingPage.tsx';

/** For whoever would rather come in with an assistant, a reader or a program. */
export function ConnectPage({ page }: Readonly<{ page: WrittenPage }>) {
  const { onThisPage } = useSiteText();
  const { title, summary, headings, html } = page;
  return (
    <ReadingPage view="land" parts={{ title: onThisPage, headings: headings }}>
      <article data-spot="antenna">
        <h1>{title}</h1>
        <p className="lead">{summary}</p>
        <ReadingText html={html} />
      </article>
    </ReadingPage>
  );
}
