import { readNow } from './domain/reading.ts';
import { type Spot, spotOf } from './domain/spots.ts';
import type { Page } from './page.ts';

/** What the visitor is looking at in the text, and what the drawing has to do about it. */
export interface Attention {
  readonly spot: Spot;
  /** Pointed at, or just read. Whoever points wins over everything else, also over the cursor. */
  readonly isPointed: boolean;
  /** Whether the drawing goes there too, or only the light. */
  readonly moves: boolean;
}

/** A pointer that only crosses the list on its way somewhere else moves nothing. */
const beforeGoing = 90;
const beforeLeaving = 380;

export interface FollowedAttention {
  now(time: number, page: Page): Attention | null;
}

/** Follows what is pointed at, what has the focus and what is being read. */
export function followAttention(signal: AbortSignal): FollowedAttention {
  let pointed: Attention | null = null;
  let next: { readonly what: Attention | null; readonly since: number } | null = null;
  let lit: HTMLElement | null = null;

  const aim = (event: Event): void => {
    const what = pointedBy(event.target);
    if (what?.spot.id !== (next ? next.what : pointed)?.spot.id) {
      next = { what, since: performance.now() };
    }
  };
  const leave = (): void => {
    next = { what: null, since: performance.now() };
  };
  document.addEventListener('pointerover', aim, { passive: true, signal });
  document.addEventListener('focusin', aim, { signal });
  document.addEventListener('focusout', leave, { signal });

  const read = ({ texts }: Page): Attention | null => {
    const at = readNow(texts, {
      scrolled: scrollY,
      most: document.documentElement.scrollHeight - innerHeight,
      height: innerHeight,
    });
    const text = texts[at];
    if (text?.element !== lit) {
      lit?.removeAttribute('data-lit');
      lit = text?.element ?? null;
      lit?.setAttribute('data-lit', '');
    }
    return text ? { spot: text.spot, isPointed: false, moves: true } : null;
  };

  return {
    now(time, page) {
      if (next && time - next.since > (next.what ? beforeGoing : beforeLeaving)) {
        pointed = next.what;
        next = null;
      }
      const reading = page.texts.length > 0 ? read(page) : null;
      return pointed ?? reading;
    },
  };
}

function pointedBy(target: EventTarget | null): Attention | null {
  const element =
    target instanceof Element
      ? target.closest<HTMLElement>(
          '[data-spots="point"] [data-spot], [data-spots="light"] [data-spot]',
        )
      : null;
  const spot = spotOf(element?.dataset['spot']);
  if (!element || !spot) return null;
  const moves = element.closest<HTMLElement>('[data-spots]')?.dataset['spots'] === 'point';
  return { spot, isPointed: true, moves };
}
