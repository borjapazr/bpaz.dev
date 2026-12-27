import { privacyIds, privacyTexts } from '@bpaz/content';

import { useLocale } from '../../shared/i18n/use-locale.ts';
import { Chapters } from '../../shared/ui/Chapters.tsx';
import { SheetPage } from '../../shared/ui/SheetPage.tsx';

/** What happens with the data of whoever comes in. */
export function PrivacyPage() {
  const { title, lead, sections } = privacyTexts[useLocale()];
  return (
    <SheetPage view="land">
      <h1>{title}</h1>
      <p className="lead">{lead}</p>
      <Chapters ids={privacyIds} sections={sections} />
    </SheetPage>
  );
}
