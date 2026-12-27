import type { Article } from '@bpaz/content';
import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { Emblem } from '../../shared/ui/Emblem.tsx';
import { Sheet } from '../../shared/ui/Sheet.tsx';

import styles from './ArticlePage.module.css';

/** Its buoy is in the light while it is read: in the drawing behind, on the free side. */
export function ArticlePage({ article }: Readonly<{ article: Article }>) {
  const locale = useLocale();
  const { writing } = useSiteText();
  return (
    <div className={styles['reading']} data-view="offing" data-spots="read">
      <Sheet>
        <article lang={article.locale} data-spot={`buoy-${article.emblem}`}>
          <Emblem name={article.emblem} />
          <h1>{article.title}</h1>
          <p className="lead">{article.summary}</p>
          <p className={styles['details']} lang={locale}>
            <time dateTime={article.published}>
              {new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
                new Date(article.published),
              )}
            </time>
            <span>{writing.minutes(article.minutes)}</span>
            {article.draft ? <span>{writing.draft}</span> : null}
          </p>
          {article.locale === locale ? null : <p className="note">{writing.onlyIn}</p>}
          {/* Compiled from our own files at build time: nothing a visitor writes gets here */}
          <div className={styles['text']} dangerouslySetInnerHTML={{ __html: article.html }} />
        </article>
        <p className={styles['ways']}>
          <Link to="/$locale/writing" params={{ locale }}>
            {writing.back}
          </Link>
          {/* Beside the text there is another one, with the buoy, where it fits */}
          <Link
            to="/$locale/world/{-$place}"
            params={wholeMap(locale)}
            search={{ article: article.slug }}
          >
            {writing.onTheMap}
          </Link>
        </p>
      </Sheet>
      <div className={styles['beside']}>
        {article.headings.length > 1 ? (
          <nav className={styles['contents']} aria-label={writing.contents}>
            <strong>{writing.contents}</strong>
            <ol lang={article.locale}>
              {article.headings.map((heading) => (
                <li key={heading.id}>
                  <a href={`#${heading.id}`}>{heading.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}
        <div className={styles['room']} data-room />
        <Link
          to="/$locale/world/{-$place}"
          params={wholeMap(locale)}
          search={{ article: article.slug }}
          className={styles['onTheMap']}
        >
          {writing.onTheMap}
        </Link>
      </div>
    </div>
  );
}
