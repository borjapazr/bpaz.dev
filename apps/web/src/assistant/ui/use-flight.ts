import { type RefObject, useCallback, useEffect, useRef } from 'react';

import { isCalm } from '../../shared/ui/is-calm.ts';
import { onPhone } from '../../shared/ui/on-phone.ts';
import { type Flight, flightFrom, touches } from './flight.ts';

/** Both wings, and how much one goes behind the other: at the same time they would look like one. */
const wings = [
  { name: 'near', late: 0 },
  { name: 'far', late: 1 },
] as const;

/** The whole of her, each wing and the time that she is in the air, all with the same clock. */
function takeOff(bird: HTMLElement, { steps, wings: beats, lasts }: Flight): readonly Animation[] {
  const goes = bird.animate(
    steps.map(({ x, y, lean, tall }) => ({
      translate: `${x.toFixed(1)}px ${y.toFixed(1)}px`,
      rotate: `${lean.toFixed(1)}deg`,
      scale: `${(2 - tall).toFixed(3)} ${tall.toFixed(3)}`,
    })),
    { duration: lasts, fill: 'backwards' },
  );
  const flaps = wings.flatMap(({ name, late }) => {
    const poses = beats.map((_, step) => {
      const open = beats[Math.max(0, step - late)] ?? 0;
      // It goes forward when it goes down, as an oar does
      return { transform: `rotate(${(open * -9).toFixed(1)}deg) scale(1, ${open.toFixed(3)})` };
    });
    // The wing, and the edge that goes under it
    return [...bird.querySelectorAll(`[data-wing='${name}']`)].map((wing) =>
      wing.animate(poses, { duration: lasts, fill: 'backwards' }),
    );
  });
  const isUp = bird.animate(null, { duration: lasts * touches });
  // She stands up when her feet touch, and not once she has stopped. If it is cancelled, whoever did it says how she is
  isUp.addEventListener('finish', () => {
    delete bird.dataset['flies'];
  });
  return [goes, ...flaps, isUp];
}

/** The screen as it is now, and once it has been drawn. */
const nextDrawing = async () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });

/**
 * She flies from the bar to her window and back, and from one end of the bar to the other when the page
 * becomes the world: nobody sees her disappear from a place and be in another. `perch` says which one it
 * is. The returned function remembers where she was, for who moves her while she is still on her way. On a
 * phone she does not move, and her window is a sheet that brings her on top.
 */
export function useFlight(jen: RefObject<HTMLElement | null>, perch: string): () => void {
  const from = useRef<DOMRect | null>(null);
  const rests = useRef<DOMRect | null>(null);
  const flying = useRef<readonly Animation[]>([]);
  const last = useRef(perch);

  useEffect(() => {
    const look = () => {
      if (flying.current.length === 0) rests.current = jen.current?.getBoundingClientRect() ?? null;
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
    for (const animation of flying.current) animation.cancel();
    rests.current = bird.getBoundingClientRect();
    const { left, top } = rests.current;
    // While the map is built there is no bar, and nobody would see where she comes from
    const isHidden = document.documentElement.dataset['entrance'] !== undefined;
    if (isHidden || isCalm()) return;
    const flight = flightFrom({ x: was.left - left, y: was.top - top });
    if (!flight) return;
    bird.dataset['flies'] = was.left > left ? 'left' : 'right';
    const animations = takeOff(bird, flight);
    flying.current = animations;
    const isStillThis = () => flying.current === animations;
    // Between the map and a page the browser holds the screen for a moment, to take its picture. She waits where she
    // was: if not, the first thing that is seen of her flight is a jump
    for (const animation of animations) animation.pause();
    void (async () => {
      await nextDrawing();
      if (isStillThis()) for (const animation of animations) animation.play();
    })();
    const lands = () => {
      if (!isStillThis()) return;
      flying.current = [];
      delete bird.dataset['flies'];
    };
    // Somebody who changes their mind cancels it, and that is a way of landing too
    void Promise.all(animations.map(async ({ finished }) => finished)).then(lands, lands);
  }, [jen, perch]);

  return useCallback(() => {
    from.current = jen.current?.getBoundingClientRect() ?? null;
  }, [jen]);
}
