import { useEffect, useState } from 'react';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import { createDraw } from '../draw.ts';

import styles from './Thinking.module.css';

/** One pass of the light, the same as in the styles: each one brings another phrase. */
const beat = 2600;

/** From one question to the next too: until all of them have been said, none is said again. */
const draw = createDraw();

/**
 * While the answer comes, what Jen is doing. A light goes over the words, and each time that it has gone she is at
 * something else, by chance. When it is known what she is looking for, that goes first. A screen reader hears only one:
 * the rest is company.
 */
export function Thinking({ clue }: Readonly<{ clue: string }>) {
  const { jen } = useSiteText();
  const [phrases, setPhrases] = useState(() => [clue === '' ? draw(jen.thinking) : clue]);
  const turn = phrases.length - 1;

  useEffect(() => {
    const timer = setInterval(() => {
      setPhrases((before) => [...before, draw(jen.thinking)]);
    }, beat);
    return () => {
      clearInterval(timer);
    };
  }, [jen]);

  return (
    <>
      <p className="visually-hidden">{phrases[0]}</p>
      <p key={turn} className={styles['thinking']} aria-hidden="true">
        {phrases[turn]}
      </p>
    </>
  );
}
