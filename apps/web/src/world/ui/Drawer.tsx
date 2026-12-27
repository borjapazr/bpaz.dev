import type { ReactNode } from 'react';

import { LineIcon } from '../../shared/ui/LineIcon.tsx';

import styles from './Drawer.module.css';

interface DrawerProps {
  readonly title: string;
  /** What can be known without opening it: "3 of 24". */
  readonly count?: string;
  readonly children: ReactNode;
}

/** Something else that the card keeps. All of them are closed, and one is open at most. */
export function Drawer({ title, count, children }: DrawerProps) {
  return (
    <details name="card" className={styles['drawer']}>
      <summary>
        <span>{title}</span>
        {count === undefined ? null : <small>{count}</small>}
        <LineIcon name="fold" />
      </summary>
      <div className={styles['inside']}>{children}</div>
    </details>
  );
}
