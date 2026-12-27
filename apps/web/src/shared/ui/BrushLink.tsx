import { Link, type LinkProps } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { farewell } from '../stage/farewell.ts';
import { LineIcon } from './LineIcon.tsx';

import styles from './BrushLink.module.css';

const stroke =
  'M3 24C9 5 21 12 34 6C46 0 57 9 70 5C84 0 96 7 98.500 27C100.500 43 97 55 99 71C100 91 88 98 74 95.500C60 93 50 101 36 97.500C22 94 12 100.500 5 88C-.8 76 3 62 1 48C-.2 38 .5 31 3 24Z';
const secondStroke =
  'M2 28C7 7 22 9 33 8C47 5 58 5 71 7C85 2 97 10 99 29C99 44 98.500 56 98 73C99 88 89 96 73 97C61 96 49 98 35 95C23 97 11 97 4 86C.5 74 2 63 2 49C1 39 0 34 2 28Z';

interface BrushLinkProps extends Pick<LinkProps, 'to' | 'params' | 'search'> {
  readonly size?: 'large' | 'small';
  /** Through it you see where it leads: the coloured map, or the drawing of the website. */
  readonly way?: 'in' | 'out';
  readonly children: ReactNode;
}

/** The way into the world and out of it: a hole made with a brush, with the other side in it. */
export function BrushLink({ size = 'large', way = 'in', children, ...link }: BrushLinkProps) {
  return (
    <Link
      {...link}
      className={styles['brush']}
      data-size={size}
      data-way={way}
      onClick={(event) => {
        if (way === 'in') farewell.say(event);
      }}
    >
      <span className={styles['window']} aria-hidden="true" />
      {way === 'out' ? (
        <span className={styles['sign']}>
          <LineIcon name="web" />
        </span>
      ) : null}
      <svg
        className={styles['edge']}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d={stroke} />
        <path d={secondStroke} />
      </svg>
      <span className={styles['text']}>{children}</span>
      <svg className={styles['arrow']} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 9.500h9V4l9 8-9 8v-5.500H3z" />
      </svg>
    </Link>
  );
}
