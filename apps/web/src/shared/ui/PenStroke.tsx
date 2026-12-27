import styles from './PenStroke.module.css';

/** The line somebody draws under a word: it says which page this is, and draws itself on hover. */
export function PenStroke() {
  return (
    <svg
      className={styles['stroke']}
      viewBox="0 0 100 8"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path pathLength="1" d="M1 5C18 2 37 6.500 56 4S88 2.500 99 4.500" />
    </svg>
  );
}
