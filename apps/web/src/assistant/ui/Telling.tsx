import { useEffect, useRef, useState } from 'react';

import { secondsBetween } from '../../shared/stage/clock.ts';
import { isCalm } from '../../shared/ui/is-calm.ts';
import { toldAfter, wordsOf } from './telling.ts';

import styles from './Telling.module.css';

interface TellingProps {
  readonly text: string;
  /** Everything has been told: now is the time for what goes under it. */
  readonly onTold: () => void;
}

/** What Jen says, word by word and at an even pace. Nothing goes with it: each word comes out light, and its ink dries. */
export function Telling({ text, onTold }: TellingProps) {
  const [told, setTold] = useState(() => (isCalm() ? Infinity : 0));
  const progress = useRef(told);
  const isTold = told >= text.length;

  useEffect(() => {
    if (progress.current >= text.length) return;
    let last = performance.now();
    let waiting = requestAnimationFrame(function step(now) {
      progress.current = toldAfter(progress.current, text.length, secondsBetween(last, now));
      last = now;
      setTold(progress.current);
      if (progress.current < text.length) waiting = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(waiting);
    };
  }, [text]);

  useEffect(() => {
    if (isTold) onTold();
  }, [isTold, onTold]);

  const words = wordsOf(text).filter(({ from }) => from < told);
  return (
    <p className={styles['telling']}>
      {words.map(({ word, from }) => (
        <span key={from} className={styles['word']}>
          {word}
        </span>
      ))}
    </p>
  );
}
