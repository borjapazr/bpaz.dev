import {
  firstName,
  firstNameWidth,
  lastName,
  lastNameWidth,
  type Outline,
} from './name-outlines.ts';

import styles from './TracedName.module.css';

const lineHeight = 880;
const baseline = 760;
const delayPerLetter = 85;

/** The name is marked first, like stone, and filled afterwards. */
export function TracedName() {
  const width = Math.max(firstNameWidth, lastNameWidth);
  return (
    <h1 className={styles['name']}>
      <span className="visually-hidden">Borja Paz</span>
      <svg viewBox={`-20 -60 ${width + 40} ${lineHeight * 2 + 60}`} aria-hidden="true">
        <Word letters={firstName} y={baseline} start={0} />
        <Word letters={lastName} y={baseline + lineHeight} start={firstName.length} />
      </svg>
    </h1>
  );
}

function Word({
  letters,
  y,
  start,
}: Readonly<{ letters: readonly Outline[]; y: number; start: number }>) {
  return (
    <g transform={`translate(0 ${y}) scale(1 -1)`}>
      {letters.map((outline, index) => (
        <path
          key={outline.x}
          d={outline.path}
          transform={`translate(${outline.x} 0)`}
          pathLength={1}
          style={{
            animationDelay: `${(start + index) * delayPerLetter}ms, ${(start + index) * delayPerLetter + 800}ms`,
          }}
        />
      ))}
    </g>
  );
}
