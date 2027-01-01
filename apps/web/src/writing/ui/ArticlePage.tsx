import type { Article } from '@bpaz/content';
import { Link } from '@tanstack/react-router';

import { longDate } from '../../shared/i18n/dates.ts';
import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { Emblem } from '../../shared/ui/Emblem.tsx';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';
import { ReadingPage, ReadingText, ReadingWays } from '../../shared/ui/ReadingPage.tsx';
import { Share } from './Share.tsx';

import styles from './ArticlePage.module.css';

/** Its buoy is in the light while it is read: in the drawing behind, on the free side. */
export function ArticlePage({ article }: Readonly<{ article: Article }>) {
  const locale = useLocale();
  const { writing } = useSiteText();
  // Beside the text on a computer, and under it where there is no room
  const onTheMap = {
    to: '/$locale/world/{-$place}',
    params: wholeMap(locale),
    search: { article: article.slug },
  } as const;
  return (
    <ReadingPage
      view="offing"
      parts={{
        title: writing.contents,
        headings: article.headings,
        lang: article.locale,
        foot: (
          <Link {...onTheMap} className={styles['onTheMap']}>
            <LineIcon name="buoy" />
            {writing.onTheMap}
          </Link>
        ),
      }}
    >
      <article lang={article.locale} data-spot={`buoy-${article.emblem}`}>
        <header>
          <div className={styles['over']}>
            <Emblem isTight name={article.emblem} />
            <p className={styles['details']} lang={locale}>
              <time dateTime={article.published}>{longDate(article.published, locale)}</time>
              <span>{writing.minutes(article.minutes)}</span>
              {article.draft ? <span>{writing.draft}</span> : null}
            </p>
          </div>
          <h1>{article.title}</h1>
          <p className="lead">{article.summary}</p>
        </header>
        {article.locale === locale ? null : <p className="note">{writing.onlyIn}</p>}
        <ReadingText html={article.html} />
      </article>
      <ReadingWays>
        <Link to="/$locale/writing" params={{ locale }}>
          {writing.back}
        </Link>
        <Link {...onTheMap} className={styles['under']}>
          {writing.onTheMap}
        </Link>
        <Share title={article.title} />
      </ReadingWays>
    </ReadingPage>
  );
}
