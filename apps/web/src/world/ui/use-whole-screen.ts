import { useLayoutEffect } from 'react';

import { lookForTheNotch } from '../../shared/stage/beside-the-notch.ts';
import { overTheScreen } from '../over-the-screen.ts';

/** Half of what the page of the map is taller than the screen: more than the bars of any browser take. */
const room = 140;

/**
 * The map gets to every edge of a phone, also where its browser says that there is no screen: under the bars of glass of
 * Safari, `over-the-screen.ts`, and under the notch when Chrome puts the page beside it, `beside-the-notch.ts`. There an
 * iPhone draws what is of the page, and what is fixed it cuts. So the map is of the page, the page is bigger than the
 * screen, and it is always seen by the same place.
 */
export function useWholeScreen(): void {
  useLayoutEffect(() => {
    const isOfApple = CSS.supports('-webkit-touch-callout', 'none');
    const root = document.documentElement;
    const goToItsPlace = () => {
      const top = isOfApple ? room : 0;
      const left =
        Number.parseFloat(getComputedStyle(root).getPropertyValue('--beyond-start')) || 0;
      if (top === 0 && left === 0) return;
      if (Math.abs(scrollY - top) > 1 || Math.abs(scrollX - left) > 1)
        scrollTo({ top, left, behavior: 'instant' });
    };
    const turn = () => {
      // It is asked here too: what is inside of the page finds out before the page itself
      lookForTheNotch();
      const { above, below } = overTheScreen();
      root.style.setProperty('--map-above', `${above}px`);
      root.style.setProperty('--map-below', `${below}px`);
      root.toggleAttribute('data-map-in-page', above > 0 || 'besideTheNotch' in root.dataset);
      goToItsPlace();
    };
    turn();
    addEventListener('resize', turn);
    // Whoever changes of page is taken to its top, and that comes after this
    addEventListener('scroll', goToItsPlace, { passive: true });
    return () => {
      removeEventListener('scroll', goToItsPlace);
      removeEventListener('resize', turn);
      delete root.dataset['mapInPage'];
    };
  }, []);
}
