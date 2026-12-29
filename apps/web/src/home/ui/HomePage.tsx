import type { ArticleSummary } from '@bpaz/content';
import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { BrushLink } from '../../shared/ui/BrushLink.tsx';
import { Circled } from '../../shared/ui/Circled.tsx';
import { Trailer } from '../../shared/ui/Trailer.tsx';
import { ArticleList } from '../../writing/ui/ArticleList.tsx';
import { TracedName } from './TracedName.tsx';

import styles from './HomePage.module.css';

/** `data-view` and `data-spots` tell the drawing behind what each text is about: `blueprint/page.ts`. */
export function HomePage({ latest }: Readonly<{ latest: readonly ArticleSummary[] }>) {
  const locale = useLocale();
  const { home, trailer, connect } = useSiteText();
  return (
    <>
      <section className={styles['hero']} data-view="overview">
        <TracedName />
        <p className={styles['trade']}>
          <strong>{home.trade.role}</strong>{' '}
          <span className={styles['company']}>
            {home.trade.at}{' '}
            <Link to="/$locale/world/{-$place}" params={{ locale, place: 'inditex' }}>
              Inditex
            </Link>
          </span>
          <small>{home.trade.about}</small>
        </p>
        {/* On a phone the drawing shows here. See `readGap` in the blueprint */}
        <div className={styles['window']} data-window />
        <p className={`lead ${styles['lead']}`}>
          <Circled of="home">{home.lead}</Circled>
        </p>
        <div className={styles['ways']}>
          <BrushLink to="/$locale/world/{-$place}" params={{ locale }}>
            {home.enter}
          </BrushLink>
          <Link to="/$locale/writing" params={{ locale }} className={styles['read']}>
            {home.read}
          </Link>
        </div>
      </section>

      <section className={styles['section']} data-size="wide" data-view="overview">
        <h2>{trailer.title}</h2>
        <p>{trailer.text}</p>
        <Trailer />
        <div className={styles['view']} data-window />
      </section>

      <section className={styles['section']} data-view="sea">
        <h2>{home.latest}</h2>
        <ArticleList articles={latest} />
        <p>
          <Link to="/$locale/writing" params={{ locale }}>
            {home.allArticles}
          </Link>
        </p>
        <div className={styles['view']} data-window />
      </section>

      <section className={styles['section']} data-side="end" data-view="hillfort">
        <h2>{home.curiosity}</h2>
        <p>{home.curiosityText}</p>
        <ul className={styles['facts']} data-spots="point">
          {home.facts.map((fact) => (
            <li key={fact.year} data-spot={fact.place}>
              <Link to="/$locale/world/{-$place}" params={{ locale, place: fact.place }}>
                <span className={styles['year']}>{fact.year}</span>
                <strong className="pointed">{fact.title}</strong>
                <span className={styles['detail']}>{fact.text}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className={styles['view']} data-window />
      </section>

      <section className={styles['section']} data-view="arteixo">
        <h2>{home.problem}</h2>
        <p>{home.problemText}</p>
        <dl className={styles['principles']}>
          {home.principles.map((principle) => (
            <div key={principle.title}>
              <dt>{principle.title}</dt>
              <dd>{principle.text}</dd>
            </div>
          ))}
        </dl>
        <p>
          <Link to="/$locale/about" params={{ locale }}>
            {home.myWay}
          </Link>
        </p>
        <div className={styles['view']} data-window />
      </section>

      <section className={styles['section']} data-side="end" data-view="lighthouse">
        <h2>{home.askJen}</h2>
        {home.askJenText.map((paragraph) => (
          <p key={paragraph}>
            <Circled of="home">{paragraph}</Circled>
          </p>
        ))}
        <div className={styles['ways']}>
          <BrushLink to="/$locale/world/{-$place}" params={{ locale, place: 'lighthouse' }}>
            {home.climb}
          </BrushLink>
          <Link to="/$locale/connect" params={{ locale }} className={styles['read']}>
            {connect}
          </Link>
        </div>
        <div className={styles['view']} data-window />
      </section>
    </>
  );
}
