import { useRouter } from '@tanstack/react-router';
import { useState } from 'react';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import { useProgress } from './progress.ts';

import styles from './LoadingSign.module.css';

declare module 'react' {
  interface CSSProperties {
    /** What is still to come, in hundredths of the bar. */
    '--left'?: string;
  }
}

/** The only thing that says that the map is on its way. Everything else keeps quiet until it is here. */
export function LoadingSign() {
  const { percent, words } = useProgress();
  const { world: text } = useSiteText();
  const { state } = useRouter();
  // Whoever comes from another page sees it go first. Whoever opens this one has nothing to wait for
  const [comesFromAPage] = useState(
    () =>
      state.resolvedLocation !== undefined &&
      state.resolvedLocation.pathname !== state.location.pathname,
  );
  return (
    <div className={styles['sign']} data-late={comesFromAPage}>
      <progress
        className="visually-hidden"
        max={100}
        value={percent}
        aria-label={text.title}
        aria-valuetext={words}
      />
      <span aria-hidden="true">{words}</span>
      <span className={styles['bar']} style={{ '--left': `${100 - percent}%` }} aria-hidden="true">
        <span className={styles['track']}>
          <i className={styles['here']} />
        </span>
        <span className={styles['glow']}>
          <i className={styles['here']} />
        </span>
      </span>
    </div>
  );
}
