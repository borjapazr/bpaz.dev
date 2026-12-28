import { connectPages } from '@bpaz/content';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { ReadingPage, ReadingText } from '../../shared/ui/ReadingPage.tsx';

/** For whoever would rather come in with an assistant, a reader or a program. */
export function ConnectPage() {
  const { onThisPage } = useSiteText();
  const { title, summary, headings, html } = connectPages[useLocale()];
  return (
    <ReadingPage view="land" parts={{ title: onThisPage, headings: headings }}>
      <article data-column data-spot="antenna">
        <h1>{title}</h1>
        <p className="lead">{summary}</p>
        <ReadingText html={html} />
      </article>
    </ReadingPage>
  );
}
