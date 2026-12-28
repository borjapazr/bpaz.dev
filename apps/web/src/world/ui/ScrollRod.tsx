import { useId } from 'react';

import styles from './ScrollRod.module.css';

/** The end of the stick, turned on a lathe: a collar of brass, a bead, a ring and a knob with its tip. */
function Knob({ side }: Readonly<{ side: 'start' | 'end' }>) {
  const id = useId();
  const [wood, brass, shade] = ['wood', 'brass', 'shade'].map((name) => `${id}${name}`);
  return (
    <svg className={styles['knob']} data-side={side} viewBox="0 0 70 48">
      <defs>
        <linearGradient id={wood} x2="0" y2="1">
          <stop stopColor="#4b2a15" />
          <stop offset=".22" stopColor="#a56b3a" />
          <stop offset=".34" stopColor="#dba56b" />
          <stop offset=".5" stopColor="#96592d" />
          <stop offset=".8" stopColor="#54301a" />
          <stop offset="1" stopColor="#331b0d" />
        </linearGradient>
        <linearGradient id={brass} x2="0" y2="1">
          <stop stopColor="#7a5416" />
          <stop offset=".28" stopColor="#f9e6a3" />
          <stop offset=".48" stopColor="#d3a340" />
          <stop offset=".8" stopColor="#86601b" />
          <stop offset="1" stopColor="#55390c" />
        </linearGradient>
        <linearGradient id={shade}>
          <stop stopColor="#1d0e05" stopOpacity=".45" />
          <stop offset=".3" stopColor="#1d0e05" stopOpacity="0" />
          <stop offset=".75" stopColor="#1d0e05" stopOpacity="0" />
          <stop offset="1" stopColor="#1d0e05" stopOpacity=".4" />
        </linearGradient>
      </defs>
      <path d="M56 15H70V33H56Z" fill={`url(#${wood})`} />
      <path
        d="M3 24C3 21 5 19.500 8 19.500 10 9 17 5 24 6.500 30 8 33 13 34 18V30C33 35 30 40 24 41.500 17 43 10 39 8 28.500 5 28.500 3 27 3 24Z"
        fill={`url(#${wood})`}
      />
      <path
        d="M3 24C3 21 5 19.500 8 19.500 10 9 17 5 24 6.500 30 8 33 13 34 18V30C33 35 30 40 24 41.500 17 43 10 39 8 28.500 5 28.500 3 27 3 24Z"
        fill={`url(#${shade})`}
      />
      <path
        d="M15.500 10.500C12.500 17 12.500 31 15.500 37.500M22 7.500C19.500 16 19.500 32 22 40.500"
        fill="none"
        stroke="#3a1f0e"
        strokeOpacity=".38"
        strokeWidth="1"
      />
      <ellipse cx="22" cy="14.500" rx="6.500" ry="2.200" fill="#ffe9c9" opacity=".5" />
      <rect x="33" y="14.500" width="5" height="19" rx="2" fill={`url(#${brass})`} />
      <ellipse cx="44" cy="24" rx="7.500" ry="13" fill={`url(#${wood})`} />
      <ellipse cx="44" cy="24" rx="7.500" ry="13" fill={`url(#${shade})`} />
      <rect x="50" y="9" width="7.500" height="30" rx="2.600" fill={`url(#${brass})`} />
      <path d="M53.750 9.500V38.500" stroke="#5f410f" strokeOpacity=".55" strokeWidth="1" />
    </svg>
  );
}

/** One end of the parchment: the paper that is left, rolled in its layers over a stick of turned wood. */
export function ScrollRod({ end }: Readonly<{ end: 'top' | 'bottom' }>) {
  return (
    <div className={styles['rod']} data-end={end} aria-hidden="true">
      <Knob side="start" />
      <div className={styles['paper']} />
      <Knob side="end" />
    </div>
  );
}
