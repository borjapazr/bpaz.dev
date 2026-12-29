import { type ReactNode, useEffect, useRef } from 'react';

import { followSources } from './follow-sources.ts';
import { PageIndex, type PageIndexProps } from './PageIndex.tsx';
import { Sheet } from './Sheet.tsx';

import styles from './ReadingPage.module.css';

interface ReadingPageProps {
  /** What the drawing shows before the text talks about anything in particular. */
  readonly view: 'land' | 'offing';
  /** What it has inside, if it has several parts. */
  readonly parts?: PageIndexProps;
  readonly children: ReactNode;
}

/**
 * Every page with a text: its sheet, the list of its parts next to it if there are several, and under that the room where
 * the drawing puts what is being read. All of them are as wide, and say in the same way where one is.
 */
export function ReadingPage({ view, parts, children }: ReadingPageProps) {
  return (
    // What is read is shown while it is read. A list is another thing: there it is what is pointed at
    <div
      className={styles['reading']}
      data-view={view}
      data-spots={parts === undefined ? undefined : 'read'}
    >
      <Sheet>{children}</Sheet>
      <div className={styles['beside']}>
        {parts ? <PageIndex {...parts} /> : null}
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
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const listened = text.current;
    if (!listened || !card.current) return;
    const listen = ({ target }: Event) => void copyFrom(target);
    listened.addEventListener('click', listen);
    const letGo = followSources(listened, card.current);
    return () => {
      letGo();
      listened.removeEventListener('click', listen);
    };
  }, []);
  return html === undefined ? (
    <div className={className} data-text>
      {children}
    </div>
  ) : (
    <>
      {/* Compiled from our own files at build time: nothing a visitor writes gets here */}
      <div ref={text} className={className} data-text dangerouslySetInnerHTML={{ __html: html }} />
      <div ref={card} className={styles['source']} popover="manual" role="tooltip" />
    </>
  );
}

/** Where to go from here, under the text. */
export function ReadingWays({ children }: Readonly<{ children: ReactNode }>) {
  return <p className={styles['ways']}>{children}</p>;
}
