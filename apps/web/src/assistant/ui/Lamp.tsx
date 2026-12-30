import styles from './Lamp.module.css';

/**
 * The lamp of the lighthouse, seen from above. It turns while Jen looks for something, and is at the tip of what she
 * writes. The light is all here: the letters are always of ink.
 */
export function Lamp({ isTurning = false }: Readonly<{ isTurning?: boolean }>) {
  return <i className={styles['lamp']} data-turning={isTurning} aria-hidden="true" />;
}
