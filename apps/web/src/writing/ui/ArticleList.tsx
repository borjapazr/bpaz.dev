import type { ArticleSummary } from '@bpaz/content';
import { Link } from '@tanstack/react-router';

import { monthAndYear } from '../../shared/i18n/dates.ts';
import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { Emblem } from '../../shared/ui/Emblem.tsx';

import styles from './ArticleList.module.css';

export function ArticleList({
  articles,
  isTheSea = false,
}: Readonly<{
  articles: readonly ArticleSummary[];
  /** The page of all of them: the drawing goes to the buoy that is pointed at, and comes back to see the whole sea. */
  isTheSea?: boolean;
}>) {
  const locale = useLocale();
  const { writing } = useSiteText();
  if (articles.length === 0) return <p>{writing.empty}</p>;
  return (
    <ul className={styles['list']} data-spots={isTheSea ? 'point' : 'light'}>
      {articles.map((article) => (
        <li key={article.slug} data-spot={`buoy-${article.emblem}`}>
          <Link to="/$locale/writing/$slug" params={{ locale, slug: article.slug }}>
            <Emblem name={article.emblem} />
            <strong className="pointed" lang={article.locale}>
              {article.title}
            </strong>
            <span lang={article.locale}>{article.summary}</span>
            <time dateTime={article.published}>
              {article.draft ? writing.draft : monthAndYear(article.published, locale)}
            </time>
          </Link>
        </li>
      ))}
    </ul>
  );
}
