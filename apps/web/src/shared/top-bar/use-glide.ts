import { useRouter } from '@tanstack/react-router';
import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';

/** From one side of the screen to the other: long enough to be followed, and the map is still on its way. */
const glide = { duration: 640, easing: 'cubic-bezier(0.32, 0.85, 0.22, 1)' } as const;
/** Its paper is whole a bit before. */
const unfolds = { ...glide, duration: 430 } as const;
/** From where it comes in when it was out of the screen, in pixels: the page had gone down. */
const above = -72;

const isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Pieces {
  /** What is on both sides, and has to be seen going from one to the other. */
  readonly tools: RefObject<HTMLElement | null>;
  /** The paper that goes with it: over the map it is wider, and it opens as it arrives. */
  readonly paper: RefObject<HTMLElement | null>;
}

/**
 * The language and the light are on the right of a page and on the left of the map. When the screen changes from one to
 * the other they go to their new place, instead of being in another one. Only their paper is moved, which costs nothing
 * while the map arrives.
 */
export function useGlide({ tools, paper }: Pieces, isWorld: boolean): void {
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
    const [from, inside, moved] = [before.current, tools.current, isWorld ? paper : tools];
    const sheet = moved.current;
    if (!from || !inside || !sheet || isStill()) return;
    const [to, whole] = [inside.getBoundingClientRect(), sheet.getBoundingClientRect()];
    const down = Math.max(above, from.top - to.top);
    const goes = sheet.animate({ translate: [`${from.left - to.left}px ${down}px`, '0 0'] }, glide);
    // It leaves being as wide as it was, and opens on the way
    const [start, end] = [to.left - whole.left, whole.right - to.left - from.width];
    const opens = sheet.animate(
      {
        clipPath: [
          `inset(-4px ${Math.max(-4, end)}px -4px ${Math.max(-4, start)}px round 12px)`,
          'inset(-4px round 12px)',
        ],
      },
      unfolds,
    );
    return () => {
      goes.cancel();
      opens.cancel();
    };
  }, [isWorld, paper, tools]);
}
