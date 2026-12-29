import { type RefObject, useCallback, useEffect, useRef } from 'react';

import { onPhone } from '../../shared/ui/on-phone.ts';
import { flightFrom } from './flight.ts';

/**
 * She flies from the bar to her window and back, and from one end of the bar to the other when the page
 * becomes the world: nobody sees her disappear from a place and be in another. `perch` says which one it
 * is. The returned function remembers where she was, for who moves her while she is still on her way. On a
 * phone she does not move, and her window is a sheet that brings her on top.
 */
export function useFlight(jen: RefObject<HTMLElement | null>, perch: string): () => void {
  const from = useRef<DOMRect | null>(null);
  const rests = useRef<DOMRect | null>(null);
  const flying = useRef<Animation | null>(null);
  const last = useRef(perch);

  useEffect(() => {
    const look = () => {
      if (!flying.current) rests.current = jen.current?.getBoundingClientRect() ?? null;
    };
    look();
    window.addEventListener('resize', look);
    return () => {
      window.removeEventListener('resize', look);
    };
  }, [jen]);

  useEffect(() => {
    const [bird, was] = [jen.current, from.current ?? rests.current];
    from.current = null;
    const hasMoved = last.current !== perch;
    last.current = perch;
    if (!bird || !was || !hasMoved || onPhone()) return;
    flying.current?.cancel();
    rests.current = bird.getBoundingClientRect();
    const { left, top } = rests.current;
    // While the map is built there is no bar, and nobody would see where she comes from
    const isHidden = document.documentElement.dataset['entrance'] !== undefined;
    if (isHidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
    // Somebody who changes their mind cancels it, and that is a way of landing too
    void animation.finished.then(lands, lands);
  }, [jen, perch]);

  return useCallback(() => {
    from.current = jen.current?.getBoundingClientRect() ?? null;
  }, [jen]);
}
