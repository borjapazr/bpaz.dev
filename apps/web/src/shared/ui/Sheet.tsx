import type { ReactNode } from 'react';

import styles from './Sheet.module.css';

/** The opaque sheet where long texts are read, with its pottery border on top. */
export function Sheet({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className={styles['sheet']}>
      <div className={styles['border']} aria-hidden="true" />
      {children}
    </div>
  );
}
