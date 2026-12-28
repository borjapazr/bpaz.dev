import type { ReactNode } from 'react';

import styles from './Sheet.module.css';

/** The opaque sheet where texts are read, with its pottery border on top. No light under it. There is only one size. */
export function Sheet({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className={styles['sheet']} data-sheet>
      <div className={styles['border']} aria-hidden="true" />
      {children}
    </div>
  );
}
