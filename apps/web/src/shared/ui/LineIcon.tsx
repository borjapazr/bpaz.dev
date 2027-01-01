import { memo } from 'react';

import { drawings } from './line-drawings.ts';

import styles from './LineIcon.module.css';

export type LineIconName = keyof typeof drawings;

/**
 * Small drawings made with the same pen as the blueprint. They never carry the meaning alone. There are some forty on the
 * map, and none of them changes when what is round them does.
 */
export const LineIcon = memo(function LineIcon({ name }: Readonly<{ name: LineIconName }>) {
  return (
    <svg className={styles['icon']} viewBox="0 0 24 24" aria-hidden="true">
      <path d={drawings[name]} />
    </svg>
  );
});
