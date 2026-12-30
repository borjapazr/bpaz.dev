import { placeTexts, secretTexts, stampTexts } from '@bpaz/content';
import { isPlaceStamp, type Locale, type StampId } from '@bpaz/contracts';
import { useId } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { stampLooks, turnOf } from './stamps.ts';

import styles from './Stamp.module.css';

const drawings = '/stamps.svg';
const whole = { x: -66, y: -66, width: 132, height: 132 } as const;

const nameOf = (id: StampId, locale: Locale) =>
  isPlaceStamp(id) ? placeTexts[locale][id].name : secretTexts[locale][id].name;

/** Long words are written smaller, so that they fit round the drawing. */
const sizeOf = (text: string, size: number, most: number) =>
  text.length > most ? (size * most) / text.length : size;

/** Where a stamp is going to be: its outline on the paper, that goes when the ink covers it. */
export function StampOutline({ id, isCovered }: Readonly<{ id: StampId; isCovered: boolean }>) {
  return (
    <svg
      className={styles['outline']}
      data-covered={isCovered}
      viewBox="-66 -66 132 132"
      aria-hidden="true"
    >
      <circle r={56} />
      <use href={`${drawings}#${id}`} transform={`rotate(${turnOf(id)})`} {...whole} />
    </svg>
  );
}

/** The stamp of a place, with its ink: worn at the edges, missing here and there, never straight. */
export function Stamp({ id, isNew = false }: Readonly<{ id: StampId; isNew?: boolean }>) {
  const locale = useLocale();
  const { credential } = useSiteText().world;
  const own = useId().replaceAll(/\W/g, '');
  const { ink, frame } = stampLooks[id];
  const name = nameOf(id, locale);
  const motto = stampTexts[locale][id];
  return (
    <svg
      className={styles['stamp']}
      data-new={isNew}
      style={{ color: ink }}
      viewBox="-66 -66 132 132"
      role="img"
      aria-label={credential.stamp(name)}
    >
      <defs>
        <filter id={`${own}ink`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves={2}
            seed={4}
            result="paper"
          />
          <feDisplacementMap in="SourceGraphic" in2="paper" scale={1.5} result="edges" />
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.055"
            numOctaves={3}
            seed={9}
            result="hand"
          />
          <feColorMatrix
            in="hand"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 2.25"
            result="pressed"
          />
          <feComposite in="edges" in2="pressed" operator="in" />
        </filter>
        <path id={`${own}top`} d="M-42 0A42 42 0 0 1 42 0" />
        <path id={`${own}bottom`} d="M-49 0A49 49 0 0 0 49 0" />
      </defs>
      <g className={styles['ink']} transform={`rotate(${turnOf(id)})`} filter={`url(#${own}ink)`}>
        <use href={`${drawings}#frame-${frame}`} {...whole} />
        <circle r={36} strokeWidth={1} />
        <use href={`${drawings}#${id}`} {...whole} />
        <g className={styles['words']}>
          <text fontSize={sizeOf(name, 10.5, 12)} letterSpacing={1.2}>
            <textPath href={`#${own}top`} startOffset="50%">
              {name.toUpperCase()}
            </textPath>
          </text>
          <text fontSize={sizeOf(motto, 8, 15)} letterSpacing={0.6}>
            <textPath href={`#${own}bottom`} startOffset="50%">
              {motto}
            </textPath>
          </text>
        </g>
      </g>
    </svg>
  );
}
