import { type RefObject, useEffect } from 'react';

/** Calls back when the visitor goes somewhere else: presses outside, moves the focus or Escape. */
export function useLeaving(
  place: RefObject<HTMLElement | null>,
  watching: boolean,
  onLeave: () => void,
): void {
  useEffect(() => {
    if (!watching) return;
    const watch = new AbortController();
    const { signal } = watch;
    const leaveIfOutside = (target: EventTarget | null) => {
      if (target instanceof Node && !place.current?.contains(target)) onLeave();
    };
    document.addEventListener('pointerdown', ({ target }) => leaveIfOutside(target), { signal });
    document.addEventListener('focusin', ({ target }) => leaveIfOutside(target), { signal });
    document.addEventListener(
      'keydown',
      ({ key }) => {
        if (key === 'Escape') onLeave();
      },
      { signal },
    );
    return () => {
      watch.abort();
    };
  }, [place, watching, onLeave]);
}
