import { type CSSProperties, useId } from 'react';

import { type Daylight, orbAt } from '../domain/orb.ts';

import styles from './HourOfTheSky.module.css';

declare module 'react' {
  interface CSSProperties {
    '--along'?: number;
    '--height'?: number;
    '--day'?: string;
  }
}

/** The last one of the day, and how far each press takes it. */
const [lastHour, quarter] = [23.75, 0.25];
const along = (hour: number) => Math.min(1, Math.max(0, hour / lastHour));

type Colours = readonly (readonly [colour: string, at: number])[];

/** The colours of a whole day, one after another, where they fall today. */
const skyOf = ({ rises, sets }: Daylight): Colours => [
  ['#0b1a4a', along(rises - 2.3)],
  ['#4b4590', along(rises - 0.9)],
  ['#f3a894', along(rises + 0.1)],
  ['#cfe0f2', along(rises + 1.2)],
  ['#7fb8ef', along(rises + 2.8)],
  ['#7fb8ef', along(sets - 2.8)],
  ['#fbdcaa', along(sets - 1)],
  ['#ff9d5c', along(sets)],
  ['#63438b', along(sets + 1)],
  ['#0b1a4a', along(sets + 2.3)],
];
const landOf = ({ rises, sets }: Daylight): Colours => [
  ['#1d3776', along(rises - 1.8)],
  ['#66986a', along(rises + 0.6)],
  ['#5f9a4e', along(rises + 2)],
  ['#5f9a4e', along(sets - 2)],
  ['#8f8544', along(sets - 0.3)],
  ['#1d3776', along(sets + 1.8)],
];

/** Where the stars are, in parts of the window. By day they are there too, but nobody sees them. */
const stars = Array.from({ length: 30 }, (_, index) => ({
  x: (index * 0.618_034 + 0.013) % 1,
  y: 4 + ((index * 23.7) % 25),
  size: 0.5 + ((index * 7) % 5) * 0.12,
}));

/** From one midnight to the next, the way that the sun and the moon follow. */
function wayOf(daylight: Daylight): string {
  const points = Array.from({ length: 97 }, (_, index) => {
    const hour = (index / 96) * lastHour;
    return `${(along(hour) * 100).toFixed(2)} ${(1 - orbAt(hour, daylight).height).toFixed(3)}`;
  });
  return `M${points.join('L')}`;
}

/** Low hills, as those of the map. */
const hills =
  'M0 26C26 18 52 20 78 25 108 30 132 14 160 12 190 10 214 26 242 26 266 26 284 21 300 22V40H0Z';

interface HourOfTheSkyProps {
  readonly hour: number;
  readonly daylight: Daylight;
  /** The hour as it is said. */
  readonly said: string;
  readonly onChoose: (hour: number) => void;
}

/** A small window with the sky of a whole day. Whoever takes the sun, or the moon, moves the hour. */
export function HourOfTheSky({ hour, daylight, said, onChoose }: HourOfTheSkyProps) {
  const id = useId();
  const orb = orbAt(hour, daylight);
  const colours = skyOf(daylight).map(
    ([colour, at]) => `${colour} calc(var(--edge) + ${at.toFixed(3)} * (100% - 2 * var(--edge)))`,
  );
  const place: CSSProperties = { '--along': along(hour), '--height': orb.height };
  const isDark = (x: number) => x < along(daylight.rises - 0.7) || x > along(daylight.sets + 0.7);
  return (
    <span className={styles['window']} style={place}>
      <span
        className={styles['sky']}
        style={{ '--day': `linear-gradient(90deg, ${colours.join(', ')})` }}
        aria-hidden="true"
      >
        <svg className={styles['stars']}>
          {stars
            .filter(({ x }) => isDark(x))
            .map(({ x, y, size }) => (
              <circle key={x} cx={`${(x * 100).toFixed(1)}%`} cy={y} r={size} />
            ))}
        </svg>
        <svg className={styles['way']} viewBox="0 0 100 1" preserveAspectRatio="none">
          <path d={wayOf(daylight)} />
        </svg>
        <span className={styles['orb']} data-what={orb.what} />
        <svg className={styles['land']} viewBox="0 0 300 40" preserveAspectRatio="none">
          <defs>
            <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="300">
              {landOf(daylight).map(([colour, at]) => (
                <stop key={at} offset={at} stopColor={colour} />
              ))}
            </linearGradient>
          </defs>
          <path d={hills} fill={`url(#${id})`} />
        </svg>
      </span>
      <input
        type="range"
        name="hour"
        min={0}
        max={lastHour}
        step={quarter}
        value={hour}
        aria-valuetext={said}
        onChange={(event) => {
          onChoose(event.target.valueAsNumber);
        }}
      />
    </span>
  );
}
