import { useLayoutEffect } from 'react';

import { lookForTheNotch } from '../../shared/stage/beside-the-notch.ts';

/** Half of what the page of the map is taller than the screen: more than the bars of any browser take. */
const room = 140;

/**
 * On an iPhone, what is fixed is laid inside of the page and never out of it. With the bars of the browser hidden the
 * screen is taller than a page that has nothing to scroll, and there was a strip of paper over the map and another
 * one under it. There the page is taller than the screen, `WorldPage.module.css`, and it is always seen by its middle.
 */
export function useWholeScreen(): void {
  useLayoutEffect(() => {
    const top = CSS.supports('-webkit-touch-callout', 'none') ? room : 0;
    const root = document.documentElement;
    const goToTheMiddle = () => {
      // Beside the notch, the page is moved what the notch takes and the map gets under it
      const left =
        Number.parseFloat(getComputedStyle(root).getPropertyValue('--beyond-start')) || 0;
      if (top === 0 && left === 0) return;
      if (Math.abs(scrollY - top) > 1 || Math.abs(scrollX - left) > 1)
        scrollTo({ top, left, behavior: 'instant' });
    };
    // It is asked here too: what is inside of the page finds out before the page itself
    const turn = () => {
      lookForTheNotch();
      goToTheMiddle();
    };
    turn();
    addEventListener('resize', turn);
    // Whoever changes of page is taken to its top, and that comes after this
    addEventListener('scroll', goToTheMiddle, { passive: true });
    return () => {
      removeEventListener('scroll', goToTheMiddle);
      removeEventListener('resize', turn);
    };
  }, []);
}
