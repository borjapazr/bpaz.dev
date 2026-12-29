import { privacyIds, privacyTexts } from '@bpaz/content';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { Chapters } from '../../shared/ui/Chapters.tsx';
import { headingsOf } from '../../shared/ui/headings-of.ts';
import { ReadingPage, ReadingText } from '../../shared/ui/ReadingPage.tsx';

/** What happens with the data of whoever comes in. */
export function PrivacyPage() {
  const { onThisPage } = useSiteText();
  const { title, lead, sections } = privacyTexts[useLocale()];
  return (
    <ReadingPage
      view="land"
      parts={{ title: onThisPage, headings: headingsOf({ ids: privacyIds, sections }) }}
    >
      <article>
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
        <ReadingText>
          <Chapters ids={privacyIds} sections={sections} />
        </ReadingText>
      </article>
    </ReadingPage>
  );
}
