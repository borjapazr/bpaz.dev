import { type ArticleSummary, type Topic, topicsOf } from '@bpaz/content';
import { useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { ReadingPage } from '../../shared/ui/ReadingPage.tsx';
import { ArticleList } from './ArticleList.tsx';

import styles from './WritingPage.module.css';

export function WritingPage({ articles }: Readonly<{ articles: readonly ArticleSummary[] }>) {
  const locale = useLocale();
  const { writing } = useSiteText();
  const [chosen, choose] = useState<Topic | null>(null);
  const topics = topicsOf(articles);
  return (
    <ReadingPage view="offing">
      <div data-column>
        <h1>{writing.title}</h1>
        <p className="lead">{writing.lead}</p>
        {/* With one topic there is nothing to choose */}
        {topics.length > 1 ? (
          <div>
            <fieldset className={styles['topics']}>
              <legend>{writing.topic}</legend>
              {[null, ...topics].map((topic) => (
                <button
                  key={topic}
                  type="button"
                  aria-pressed={topic === chosen}
                  onClick={() => {
                    choose(topic);
                  }}
                >
                  {topic ? writing.topics[topic] : writing.allTopics}
                </button>
              ))}
            </fieldset>
          </div>
        ) : null}
        <ArticleList
          articles={articles.filter(({ topic }) => chosen === null || topic === chosen)}
        />
        <p className="note">
          <a href={`/${locale}/feed.xml`}>{writing.feed}</a>
        </p>
      </div>
    </ReadingPage>
  );
}
