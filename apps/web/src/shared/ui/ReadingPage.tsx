import { type ReactNode, useEffect, useRef } from 'react';

import { PageIndex, type PageIndexProps } from './PageIndex.tsx';
import { Sheet } from './Sheet.tsx';

import styles from './ReadingPage.module.css';

interface ReadingPageProps extends PageIndexProps {
  /** What the drawing shows before the text talks about anything in particular. */
  readonly view: 'land' | 'offing';
  /** Code, tables and pictures need room. The rest of the site has the sheet of always. */
  readonly isWide?: boolean;
  readonly children: ReactNode;
}

/**
 * A page with several parts: its sheet, what it has inside next to it, and under that the room where the drawing puts what
 * is being read. All of them say in the same way where one is.
 */
export function ReadingPage({ view, isWide = false, children, ...index }: ReadingPageProps) {
  return (
    <div className={styles['reading']} data-view={view} data-spots="read" data-wide-sheet={isWide}>
      <Sheet isWide={isWide}>{children}</Sheet>
      <div className={styles['beside']}>
        <PageIndex {...index} />
        <div className={styles['room']} data-room />
      </div>
    </div>
  );
}

/** The buttons over the blocks of code come in the text, so it is the text who listens. */
async function copyFrom(target: EventTarget | null): Promise<void> {
  const button = target instanceof Element ? target.closest('button[data-copy]') : null;
  const code = button?.closest('figure')?.querySelector('pre')?.textContent;
  if (!(button instanceof HTMLElement) || !code) return;
  await navigator.clipboard.writeText(code.trimEnd());
  button.dataset['copy'] = 'done';
  setTimeout(() => {
    button.dataset['copy'] = '';
  }, 1600);
}

/** The text itself. What it is made of is dressed here, whoever has written it: a file or a page. */
export function ReadingText({ html, children }: Readonly<{ html?: string; children?: ReactNode }>) {
  const className = styles['text'];
  const text = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const listen = ({ target }: Event) => void copyFrom(target);
    const listened = text.current;
    listened?.addEventListener('click', listen);
    return () => {
      listened?.removeEventListener('click', listen);
    };
  }, []);
  return html === undefined ? (
    <div className={className} data-text>
      {children}
    </div>
  ) : (
    // Compiled from our own files at build time: nothing a visitor writes gets here
    <div ref={text} className={className} data-text dangerouslySetInnerHTML={{ __html: html }} />
  );
}

/** Where to go from here, under the text. */
export function ReadingWays({ children }: Readonly<{ children: ReactNode }>) {
  return <p className={styles['ways']}>{children}</p>;
}
