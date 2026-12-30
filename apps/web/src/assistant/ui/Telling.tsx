import { Fragment, useEffect, useRef, useState } from 'react';

import { secondsBetween } from '../../shared/stage/clock.ts';
import { Lamp } from './Lamp.tsx';
import { toldAfter, wordsOf } from './telling.ts';

import styles from './Telling.module.css';

interface TellingProps {
  readonly text: string;
  /** Everything has been told: now is the time for what goes under it. */
  readonly onTold: () => void;
}

const isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** What Jen says, word by word and at an even pace: the lamp of the lighthouse goes at the tip, and the ink dries behind it. */
export function Telling({ text, onTold }: TellingProps) {
  const [told, setTold] = useState(() => (isStill() ? Infinity : 0));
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
      {words.map(({ word, from }, index) => (
        <Fragment key={from}>
          <span className={styles['word']}>{word.trimEnd()}</span>
          {/* Right after the last word, and with no width: it never begins a line on its own */}
          {index === words.length - 1 && !isTold ? (
            <span className={styles['tip']}>
              <Lamp />
            </span>
          ) : null}
          {word.slice(word.trimEnd().length)}
        </Fragment>
      ))}
    </p>
  );
}
