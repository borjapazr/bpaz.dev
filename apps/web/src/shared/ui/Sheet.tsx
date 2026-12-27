import type { ReactNode } from 'react';

import styles from './Sheet.module.css';

interface SheetProps {
  /** An article has tables, code and pictures: on a computer it takes what its index leaves. */
  readonly isWide?: boolean;
  readonly children: ReactNode;
}

/** The opaque sheet where long texts are read, with its pottery border on top. No light under it. */
export function Sheet({ isWide = false, children }: SheetProps) {
  return (
    <div className={styles['sheet']} data-sheet data-wide={isWide}>
      <div className={styles['border']} aria-hidden="true" />
      {children}
    </div>
  );
}
