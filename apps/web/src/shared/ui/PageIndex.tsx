import { type ReactNode, useEffect, useRef, useState } from 'react';

import { eyesAt, readingPlace } from '../reading/reading-place.ts';

import styles from './PageIndex.module.css';

/** A part of a page, with its own address inside it. */
export interface Heading {
  readonly id: string;
  readonly text: string;
}

export interface PageIndexProps {
  /** What it is called: "In this article". */
  readonly title: string;
  readonly headings: readonly Heading[];
  /** The language of the text, when it is not the one of the page. */
  readonly lang?: string | undefined;
  /** What goes under it, if there is something. */
  readonly foot?: ReactNode;
}

/** The parts of a page, and a line of ink that goes down next to them as they are read. */
export function PageIndex({ title, headings, lang, foot }: PageIndexProps) {
  const list = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(-1);

  useEffect(() => {
    let waiting = 0;
    function look(): void {
      waiting = 0;
      const { scrollHeight } = document.documentElement;
      const parts = headings.map(({ id }) => document.getElementById(id));
      const tops = parts.map((part) => part?.getBoundingClientRect().top ?? Infinity);
      const text = parts[0]?.closest('[data-text]');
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
    <nav className={styles['index']} aria-label={title} data-parts>
      <strong>{title}</strong>
      <ol ref={list} lang={lang}>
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
      {foot}
    </nav>
  );
}
