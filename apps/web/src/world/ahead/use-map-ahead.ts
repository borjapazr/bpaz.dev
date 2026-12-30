import { useEffect } from 'react';

/** What somebody needs to have begun to read, in milliseconds. */
const settles = 4000;

/**
 * While somebody reads, what the map needs to open travels behind everything else: whoever enters afterwards finds it at
 * home. Nothing of it is run here, and nobody notices. See docs/architecture/decisions/0028-the-map-brought-ahead.md.
 */
export function useMapAhead(isReading: boolean): void {
  useEffect(() => {
    // While developing nothing has been built, and there is nothing to bring
    if (!isReading || import.meta.env.DEV) return;
    let isOver = false;
    const timer = setTimeout(() => {
      // A page that is not finished yet has enough with itself
      if (document.readyState !== 'complete') return;
      void (async () => {
        const { bringMapAhead } = await import('./bring-ahead.ts');
        await bringMapAhead(() => isOver);
      })();
    }, settles);
    return () => {
      isOver = true;
      clearTimeout(timer);
    };
  }, [isReading]);
}
