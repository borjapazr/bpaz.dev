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
/** The holes of a letter wait until most of its silhouette is there, and are shorter. */
const silhouette = { wait: 0, takes: 1050 };
const hole = { wait: 560, takes: 520 };
const filled = 960;

/** The name is marked first, line by line, like stone, and filled afterwards. */
export function TracedName() {
  return (
    <h1 className={styles['name']} translate="no">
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
        {letters.map(({ x, contours }, index) => {
          const begins = (start + index) * delayPerLetter;
          return (
            <g key={x} transform={`translate(${x} 0)`}>
              <path
                data-letter
                d={contours.join('')}
                style={{ animationDelay: `${begins + filled}ms` }}
              />
              {contours.map((contour, order) => {
                const { wait, takes } = order === 0 ? silhouette : hole;
                return (
                  <path
                    key={contour}
                    className={styles['line']}
                    d={contour}
                    pathLength={1}
                    style={{
                      animationDelay: `${begins + wait}ms, ${begins + filled}ms`,
                      animationDuration: `${takes}ms, 550ms`,
                    }}
                  />
                );
              })}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
