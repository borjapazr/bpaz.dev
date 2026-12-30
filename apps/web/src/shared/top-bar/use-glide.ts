import { useRouter } from '@tanstack/react-router';
import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';

import { isCalm } from '../ui/is-calm.ts';
import { onPhone } from '../ui/on-phone.ts';

/** From one side of the screen to the other: long enough to be followed, and the map is still on its way. */
const glide = { duration: 640, easing: 'cubic-bezier(0.32, 0.85, 0.22, 1)' } as const;
/** From where it comes in when it was out of the screen, in pixels: the page had gone down. */
const above = -72;

interface Pieces {
  /** The paper of everything over the map. On a page each thing has its own. */
  readonly bar: RefObject<HTMLElement | null>;
  /** What is on both sides, and has to be seen going from one to the other. */
  readonly tools: RefObject<HTMLElement | null>;
}

/**
 * The language and the light are on the right of a page and on the left of the map. When the screen changes from one to
 * the other they go to their new place, instead of being in another one. On the map they have company, and it comes out
 * on the way: the paper grows with what is written on it, and is always whole. A phone has its own way, in the styles.
 */
export function useGlide({ bar, tools }: Pieces, isWorld: boolean): void {
  const router = useRouter();
  const before = useRef<DOMRect | null>(null);
  const side = useRef(isWorld);

  useEffect(
    () =>
      router.subscribe('onBeforeNavigate', () => {
        before.current = tools.current?.getBoundingClientRect() ?? null;
      }),
    [router, tools],
  );

  useLayoutEffect(() => {
    if (side.current === isWorld) return;
    side.current = isWorld;
    const [from, inside, paper] = [before.current, tools.current, bar.current];
    if (!from || !inside || !paper || onPhone() || isCalm()) return;
    const to = inside.getBoundingClientRect();
    const down = Math.max(above, from.top - to.top);
    const name = isWorld ? paper.querySelector<HTMLElement>('[data-brand]') : null;
    const sound = isWorld ? inside.lastElementChild : null;
    // The name is before them, so while it is not there they begin that much before
    const across = from.left - to.left + (name?.offsetWidth ?? 0);
    const moves = (isWorld ? paper : inside).animate(
      { translate: [`${across}px ${down}px`, '0 0'] },
      glide,
    );
    const comeOut = [name, sound].map((part) =>
      part?.animate({ width: ['0', `${part.clientWidth}px`], opacity: [0, 1] }, glide),
    );
    return () => {
      for (const animation of [moves, ...comeOut]) animation?.cancel();
    };
  }, [isWorld, bar, tools]);
}
