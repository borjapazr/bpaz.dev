import type { ReactNode } from 'react';

import { LineIcon } from '../../shared/ui/LineIcon.tsx';

import styles from './Drawer.module.css';

interface DrawerProps {
  readonly title: string;
  /** What can be known without opening it: "3 of 24". */
  readonly count?: string;
  /** It opens by itself, and then nobody has asked to be taken to it. */
  readonly isOpen?: boolean;
  readonly children: ReactNode;
}

/** Something else that the card keeps. One is open at most, and almost always none. */
export function Drawer({ title, count, isOpen = false, children }: DrawerProps) {
  return (
    <details
      name="card"
      open={isOpen}
      className={styles['drawer']}
      onToggle={({ currentTarget }) => {
        // What it keeps may be under the edge of the card
        if (currentTarget.open && !isOpen)
          currentTarget.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }}
    >
      <summary>
        <span>{title}</span>
        {count === undefined ? null : <small>{count}</small>}
        <LineIcon name="fold" />
      </summary>
      <div className={styles['inside']}>{children}</div>
    </details>
  );
}
