import { useLayoutEffect } from 'react';

/** Half of what the page of the map is taller than the screen: more than the bars of any browser take. */
const room = 140;

/**
 * On an iPhone, what is fixed is laid inside of the page and never out of it. With the bars of the browser hidden the
 * screen is taller than a page that has nothing to scroll, and there was a strip of paper over the map and another
 * one under it. There the page is taller than the screen, `WorldPage.module.css`, and it is always seen by its middle.
 */
export function useWholeScreen(): void {
  useLayoutEffect(() => {
    if (!CSS.supports('-webkit-touch-callout', 'none')) return;
    const goToTheMiddle = () => {
      if (Math.abs(scrollY - room) > 1) scrollTo({ top: room, behavior: 'instant' });
    };
    goToTheMiddle();
    // Whoever changes of page is taken to its top, and that comes after this
    addEventListener('scroll', goToTheMiddle, { passive: true });
    return () => {
      removeEventListener('scroll', goToTheMiddle);
    };
  }, []);
}
