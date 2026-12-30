import styles from './PotteryBorder.module.css';

/** The blue and white border of the pottery of Sargadelos, that every sheet of the site has on top. */
export function PotteryBorder({ size = 'large' }: Readonly<{ size?: 'large' | 'small' }>) {
  return <div className={styles['pottery']} data-size={size} aria-hidden="true" />;
}
