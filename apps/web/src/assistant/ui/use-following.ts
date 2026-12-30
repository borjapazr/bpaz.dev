import { type RefObject, useEffect, useRef } from 'react';

import { isCalm } from '../../shared/ui/is-calm.ts';

/** This close to the end, in pixels, somebody is reading the last thing. */
const near = 36;
/** How much of the way that is left is done in each frame. */
const haste = 0.16;

/**
 * Goes down with what is being written, as the eyes of who reads do. Whoever goes up to read something again
 * is left there, until they come back to the end or something new is asked. `asked` is the last thing that somebody has
 * asked, and 0 when nobody has.
 */
export function useFollowing(
  box: RefObject<HTMLElement | null>,
  text: RefObject<HTMLElement | null>,
  asked: number,
): void {
  // Until something is asked there is nothing to go after: what she offers is read from the top
  const isFollowing = useRef(asked > 0);
  const answered = useRef(asked);

  useEffect(() => {
    if (answered.current === asked) return;
    answered.current = asked;
    isFollowing.current = asked > 0;
  }, [asked]);

  useEffect(() => {
    const [seen, written] = [box.current, text.current];
    if (!seen || !written) return;
    const isStill = isCalm();
    let frame = 0;
    const left = () => seen.scrollHeight - seen.clientHeight - seen.scrollTop;
    const go = () => {
      frame = 0;
      const rest = left();
      if (!isFollowing.current || rest < 1) return;
      // Browsers keep whole pixels, and less than one would never arrive
      seen.scrollTop += isStill ? rest : Math.max(1, rest * haste);
      frame = requestAnimationFrame(go);
    };
    const follow = () => {
      if (frame === 0) frame = requestAnimationFrame(go);
    };
    const letGo = () => {
      isFollowing.current = false;
    };
    const onWheel = ({ deltaY }: WheelEvent) => {
      if (deltaY < 0) letGo();
    };
    // With a finger, a wheel, the bar or a key: here nobody but them goes up
    let [height, top] = [seen.scrollHeight, seen.scrollTop];
    const onScroll = () => {
      const isShorter = seen.scrollHeight < height;
      if (seen.scrollTop < top - 1 && !isShorter) letGo();
      if (left() < near) isFollowing.current = true;
      [height, top] = [seen.scrollHeight, seen.scrollTop];
    };
    const grows = new ResizeObserver(follow);
    grows.observe(written);
    grows.observe(seen);
    seen.addEventListener('wheel', onWheel, { passive: true });
    seen.addEventListener('touchmove', letGo, { passive: true });
    seen.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      grows.disconnect();
      seen.removeEventListener('wheel', onWheel);
      seen.removeEventListener('touchmove', letGo);
      seen.removeEventListener('scroll', onScroll);
    };
  }, [box, text]);
}
