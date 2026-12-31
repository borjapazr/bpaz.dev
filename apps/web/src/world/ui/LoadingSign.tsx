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

/**
 * The only thing that says that the map is on its way. Everything else keeps quiet until it is here. When it is, `isOver`,
 * the bar gets to its end before the sign goes: on a quick network it was taken away by the middle.
 */
export function LoadingSign({ isOver }: Readonly<{ isOver: boolean }>) {
  const progress = useProgress();
  const { world: text } = useSiteText();
  const { state } = useRouter();
  // Whoever comes from another page sees it go first. Whoever opens this one has nothing to wait for
  const [comesFromAPage] = useState(
    () =>
      state.resolvedLocation !== undefined &&
      state.resolvedLocation.pathname !== state.location.pathname,
  );
  const [hasLeft, setHasLeft] = useState(isOver);
  if (hasLeft && !isOver) setHasLeft(false);
  if (hasLeft && isOver) return null;
  const { percent, words } = isOver ? { percent: 100, words: text.almost } : progress;
  return (
    <div
      className={styles['sign']}
      data-late={comesFromAPage}
      data-over={isOver}
      aria-hidden={isOver}
      style={{ '--left': `${100 - percent}%` }}
      onAnimationEnd={({ animationName }) => {
        // Coming in is an animation too, and it may end when it is already leaving
        if (animationName.includes('leave')) setHasLeft(true);
      }}
    >
      <progress
        className="visually-hidden"
        max={100}
        value={percent}
        aria-label={text.title}
        aria-valuetext={words}
      />
      <span aria-hidden="true">{words}</span>
      <span className={styles['track']} aria-hidden="true">
        <span>
          <i />
        </span>
      </span>
    </div>
  );
}
