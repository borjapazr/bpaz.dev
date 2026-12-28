import {
  type ArticleSummary,
  festivalTexts,
  parchmentTexts,
  placeTexts,
  secretTexts,
  siteTexts,
} from '@bpaz/content';
import type { Locale, PlaceId } from '@bpaz/contracts';
import { Link, useHydrated } from '@tanstack/react-router';
import { Fragment, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { ExternalLink } from '../../shared/ui/ExternalLink.tsx';
import { galicianTime } from '../domain/hours.ts';
import { fieldOn } from '../domain/season.ts';
import { dayOfTheYear } from '../domain/year.ts';
import { PlaceStamp } from './PlaceStamp.tsx';
import type { Sight } from './sight.ts';

import styles from './SightText.module.css';

export function titleOf(sight: Sight, locale: Locale): string {
  switch (sight.kind) {
    case 'place':
      return placeTexts[locale][sight.id].name;
    case 'article':
      return sight.article.title;
    case 'buoys':
      return siteTexts[locale].writing.title;
    case 'festival':
      return festivalTexts[locale][sight.id].name;
    case 'secret':
      return secretTexts[locale][sight.id].name;
  }
}

/** What the cornfield is doing. The page was written another day, so it is said when it wakes up. */
function FieldToday() {
  const { field } = useSiteText().world;
  const [state] = useState(() => fieldOn(dayOfTheYear(galicianTime(new Date()).day)));
  return useHydrated() ? <p>{field[state]}</p> : null;
}

/** All that a place has to say. */
export function PlaceText({ place }: Readonly<{ place: PlaceId }>) {
  const locale = useLocale();
  const { paragraphs, list, links } = placeTexts[locale][place];
  return (
    <>
      {paragraphs.map((paragraph, index) => (
        <Fragment key={paragraph}>
          <p>{paragraph}</p>
          {list?.after === index + 1 ? (
            <dl>
              {list.rows.map(({ term, text }) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </Fragment>
      ))}
      {place === 'cornfield' ? <FieldToday /> : null}
      {place === 'vigo' ? (
        <p>
          <Link
            to="/$locale/world/{-$place}"
            params={wholeMap(locale)}
            search={{ festival: 'christmas', moment: 'night' }}
            resetScroll={false}
          >
            {festivalTexts[locale].christmas.name}
          </Link>
        </p>
      ) : null}
      {links ? (
        <ul className={styles['links']}>
          {links.map((link) => (
            <li key={link.href}>
              <ExternalLink href={link.href}>{link.label}</ExternalLink>
              {link.text ? <span>{link.text}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

/** All the articles: each one goes to its buoy. */
export function ArticlesAfloat({ articles }: Readonly<{ articles: readonly ArticleSummary[] }>) {
  const locale = useLocale();
  return (
    <ul className={styles['afloat']}>
      {articles.map((one) => (
        <li key={one.slug}>
          <Link
            to="/$locale/world/{-$place}"
            params={wholeMap(locale)}
            search={{ article: one.slug }}
            resetScroll={false}
            lang={one.locale}
          >
            {one.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}

interface SightTextProps {
  readonly sight: Sight;
  readonly articles: readonly ArticleSummary[];
}

/** What the card says of what is being looked at. */
export function SightText({ sight, articles }: SightTextProps) {
  const locale = useLocale();
  const {
    world: { buoys },
    writing,
  } = useSiteText();
  switch (sight.kind) {
    case 'place':
      return (
        <>
          <PlaceStamp key={sight.id} place={sight.id} />
          <PlaceText place={sight.id} />
        </>
      );
    case 'article':
      return (
        <>
          <p lang={sight.article.locale}>{sight.article.summary}</p>
          <p>
            <Link to="/$locale/writing/$slug" params={{ locale, slug: sight.id }}>
              {buoys.read}
            </Link>
          </p>
        </>
      );
    case 'buoys':
      return (
        <>
          <p>{articles.length > 0 ? writing.lead : writing.empty}</p>
          <ArticlesAfloat articles={articles} />
        </>
      );
    case 'festival':
      return <p>{festivalTexts[locale][sight.id].text}</p>;
    case 'secret':
      return (
        <>
          <p>{secretTexts[locale][sight.id].how}</p>
          <p>
            <Link
              to="/$locale/world/{-$place}"
              params={wholeMap(locale)}
              search={{ open: 'parchment' }}
              resetScroll={false}
            >
              {parchmentTexts[locale].back}
            </Link>
          </p>
        </>
      );
  }
}
