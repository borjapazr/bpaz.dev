import { veilAround } from '../theme/theme.ts';

import styles from './Veil.module.css';

/**
 * Darkens the page behind a window. It is of the page, and not the `::backdrop` of the window: Safari looks at the middle
 * of both ends of the screen, and if there is something fixed it paints all that is under its bar and under the hour
 * with one colour. What is of the page is seen there as it is. Returns how to take it away.
 */
export function veilThePage(): () => void {
  const veil = document.createElement('div');
  veil.className = styles['veil'] ?? '';
  veil.style.top = `${Math.round(scrollY)}px`;
  document.body.append(veil);
  veilAround(true);
  return () => {
    veil.remove();
    veilAround(false);
  };
}
