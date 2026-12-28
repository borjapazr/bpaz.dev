import type { Article } from '@bpaz/content';
import { Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';
import { eyesAt, readingPlace } from '../domain/reading-place.ts';

import styles from './ArticleIndex.module.css';

/** The parts of an article, and a line of ink that goes down next to them as they are read. */
export function ArticleIndex({ article }: Readonly<{ article: Article }>) {
  const { headings } = article;
  const locale = useLocale();
  const { writing } = useSiteText();
  const list = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(-1);

  useEffect(() => {
    let waiting = 0;
    function look(): void {
      waiting = 0;
      const { scrollHeight } = document.documentElement;
      const parts = headings.map(({ id }) => document.getElementById(id));
      const tops = parts.map((part) => part?.getBoundingClientRect().top ?? Infinity);
      const text = parts[0]?.parentElement;
      const end = text?.getBoundingClientRect().bottom ?? Infinity;
      const scrolled = window.scrollY / Math.max(1, scrollHeight - window.innerHeight);
      const { index, part } = readingPlace(tops, end, eyesAt(window.innerHeight, scrolled));
      setCurrent(index);
      if (!list.current) return;
      const links = [...list.current.children].filter((one) => one instanceof HTMLElement);
      const from = index < 0 ? 0 : (links[index]?.offsetTop ?? 0);
      const to = links[index + 1]?.offsetTop ?? list.current.offsetHeight;
      list.current.style.setProperty('--read', `${(from + (to - from) * part).toFixed(1)}px`);
    }
    const soon = () => {
      waiting ||= requestAnimationFrame(look);
    };
    soon();
    window.addEventListener('scroll', soon, { passive: true });
    window.addEventListener('resize', soon);
    return () => {
      cancelAnimationFrame(waiting);
      window.removeEventListener('scroll', soon);
      window.removeEventListener('resize', soon);
    };
  }, [headings]);

  return (
    <nav className={styles['index']} aria-label={writing.contents}>
      <strong>{writing.contents}</strong>
      <ol ref={list} lang={article.locale}>
        {headings.map((heading, index) => (
          <li key={heading.id}>
            <a
              href={`#${heading.id}`}
              data-read={index < current}
              aria-current={index === current ? 'location' : undefined}
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ol>
      <Link
        to="/$locale/world/{-$place}"
        params={wholeMap(locale)}
        search={{ article: article.slug }}
        className={styles['onTheMap']}
      >
        <LineIcon name="buoy" />
        {writing.onTheMap}
      </Link>
    </nav>
  );
}
