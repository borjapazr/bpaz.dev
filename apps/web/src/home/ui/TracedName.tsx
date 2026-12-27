import {
  firstName,
  firstNameWidth,
  lastName,
  lastNameWidth,
  type Outline,
} from './name-outlines.ts';

import styles from './TracedName.module.css';

const baseline = 760;
const delayPerLetter = 85;

/** The name is marked first, like stone, and filled afterwards. */
export function TracedName() {
  return (
    <h1 className={styles['name']}>
      <span className="visually-hidden">Borja Paz</span>
      <Word letters={firstName} width={firstNameWidth} start={0} />
      <Word letters={lastName} width={lastNameWidth} start={firstName.length} />
    </h1>
  );
}

function Word({
  letters,
  width,
  start,
}: Readonly<{ letters: readonly Outline[]; width: number; start: number }>) {
  return (
    <svg viewBox={`0 0 ${width} 880`} aria-hidden="true">
      <g transform={`translate(0 ${baseline}) scale(1 -1)`}>
        {letters.map((outline, index) => (
          <path
            key={outline.x}
            data-letter
            d={outline.path}
            transform={`translate(${outline.x} 0)`}
            pathLength={1}
            style={{
              animationDelay: `${(start + index) * delayPerLetter}ms, ${(start + index) * delayPerLetter + 800}ms`,
            }}
          />
        ))}
      </g>
    </svg>
  );
}
