import type { ArticleSummary } from '@bpaz/content';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import { Sheet } from '../../shared/ui/Sheet.tsx';
import { ArticleList } from './ArticleList.tsx';

export function WritingPage({ articles }: Readonly<{ articles: readonly ArticleSummary[] }>) {
  const { writing } = useSiteText();
  return (
    <div data-view="sea">
      <Sheet>
        <h1>{writing.title}</h1>
        <p className="lead">{writing.lead}</p>
        <ArticleList articles={articles} />
      </Sheet>
    </div>
  );
}
