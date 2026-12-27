import { useEffect, useState } from 'react';

import { useSiteText } from '../../shared/i18n/use-locale.ts';

import styles from './Thinking.module.css';

/** One pass of the light, the same as in the styles: each one brings another phrase. */
const beat = 2400;

/**
 * While the answer comes, the light of the lighthouse goes over what Jen is doing, and each pass finds
 * something else. When it is known what she is looking for, that goes first. A screen reader hears
 * only one: the rest is company.
 */
export function Thinking({ clue }: Readonly<{ clue: string }>) {
  const { jen } = useSiteText();
  const phrases = clue === '' ? jen.thinking : [clue, ...jen.thinking.slice(1)];
  const [turn, setTurn] = useState(0);
  const isLast = turn === phrases.length - 1;

  useEffect(() => {
    if (isLast) return;
    const timer = setTimeout(() => {
      setTurn(turn + 1);
    }, beat);
    return () => {
      clearTimeout(timer);
    };
  }, [turn, isLast]);

  return (
    <>
      <p className="visually-hidden">{phrases[0]}</p>
      <div key={turn} className={styles['light']} aria-hidden="true">
        <p>{phrases[turn]}</p>
      </div>
    </>
  );
}
