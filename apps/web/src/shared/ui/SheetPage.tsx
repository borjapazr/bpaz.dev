import type { ReactNode } from 'react';

import { Sheet } from './Sheet.tsx';

import styles from './SheetPage.module.css';

interface SheetPageProps {
  /** What the drawing shows before the text talks about anything in particular. */
  readonly view: 'land' | 'offing';
  readonly children: ReactNode;
}

/** A page that is read on its sheet, with the rest of the screen for the drawing. */
export function SheetPage({ view, children }: SheetPageProps) {
  return (
    <div className={styles['page']} data-view={view}>
      <Sheet>{children}</Sheet>
      <div className={styles['room']} data-room />
    </div>
  );
}
