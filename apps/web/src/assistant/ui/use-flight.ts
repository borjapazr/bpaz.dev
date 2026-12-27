import { type RefObject, useCallback, useEffect, useRef } from 'react';

import { onPhone } from '../../shared/ui/on-phone.ts';
import { flightFrom } from './flight.ts';

/**
 * She flies from the bar to her window, and back. The returned function has to be called just before she
 * moves: it is what remembers where she was. On a phone the window is a sheet, that brings her on top.
 */
export function useFlight(jen: RefObject<HTMLElement | null>, isOpen: boolean): () => void {
  const from = useRef<DOMRect | null>(null);
  const flying = useRef<Animation | null>(null);
  const wasOpen = useRef(isOpen);

  useEffect(() => {
    const [bird, was] = [jen.current, from.current];
    from.current = null;
    const hasMoved = wasOpen.current !== isOpen;
    wasOpen.current = isOpen;
    if (!bird || !was || !hasMoved || onPhone()) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    flying.current?.cancel();
    const { left, top } = bird.getBoundingClientRect();
    const flight = flightFrom({ x: was.left - left, y: was.top - top });
    if (!flight) return;
    bird.dataset['flies'] = was.left > left ? 'left' : 'right';
    const animation = bird.animate(
      flight.steps.map(({ x, y, lean }) => ({
        translate: `${x.toFixed(1)}px ${y.toFixed(1)}px`,
        rotate: `${lean.toFixed(1)}deg`,
      })),
      { duration: flight.lasts },
    );
    flying.current = animation;
    const lands = () => {
      if (flying.current !== animation) return;
      flying.current = null;
      delete bird.dataset['flies'];
    };
    animation.addEventListener('finish', lands);
    animation.addEventListener('cancel', lands);
  }, [jen, isOpen]);

  return useCallback(() => {
    from.current = jen.current?.getBoundingClientRect() ?? null;
  }, [jen]);
}
