import type { ArticleSummary } from '@bpaz/content';
import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { Emblem } from '../../shared/ui/Emblem.tsx';

import styles from './ArticleList.module.css';

export function ArticleList({ articles }: Readonly<{ articles: readonly ArticleSummary[] }>) {
  const locale = useLocale();
  const { writing } = useSiteText();
  if (articles.length === 0) return <p>{writing.empty}</p>;
  return (
    <ul className={styles['list']} data-spots="light">
      {articles.map((article) => (
        <li key={article.slug} data-spot={`buoy-${article.emblem}`}>
          <Link to="/$locale/writing/$slug" params={{ locale, slug: article.slug }}>
            <Emblem name={article.emblem} />
            <strong lang={article.locale}>{article.title}</strong>
            <span lang={article.locale}>{article.summary}</span>
            <time dateTime={article.published}>
              {article.draft ? writing.draft : formatDate(article.published, locale)}
            </time>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function formatDate(date: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(date));
}
