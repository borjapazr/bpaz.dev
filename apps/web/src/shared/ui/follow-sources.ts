import { type Box, placeCard } from '../reading/place-card.ts';
import { proportion } from '../stage/proportion.ts';

/** Time to go from the number to its card, to press what it says. In milliseconds. */
const patience = 180;
/** What is left free at the edges of the screen. */
const margin = 12;
/** What the bar takes from the bottom of the screen, with some air. */
const barRoom = 82;
/** How far the line can go before its card is about something else. */
const near = 8;

const numberIn = (target: EventTarget | null): HTMLAnchorElement | null =>
  target instanceof Element ? target.closest<HTMLAnchorElement>('a[data-footnote-ref]') : null;

/** A finger that goes by is not pointing at anything. */
const onlyMouse =
  (what: (event: PointerEvent) => void) =>
  (event: PointerEvent): void => {
    if (event.pointerType === 'mouse') what(event);
  };

/** What the note says, without the arrows that bring back to the text. */
function noteOf(number: HTMLAnchorElement): DocumentFragment | null {
  const note = document.getElementById(decodeURIComponent(number.hash.slice(1)));
  if (!note) return null;
  const said = document.createDocumentFragment();
  for (const part of note.cloneNode(true).childNodes) said.append(part.cloneNode(true));
  for (const back of said.querySelectorAll('[data-footnote-backref]')) back.remove();
  // Whoever goes with the keyboard has the whole note one press away: here it is only read
  for (const link of said.querySelectorAll('a')) link.tabIndex = -1;
  return said;
}

/**
 * The sources of a text, at hand: whoever points at a number, or gets to it with the keyboard, or touches it, reads what it
 * says without leaving the line. One card for all of them, in the top layer, so that nothing cuts it. It does what WCAG
 * asks of what comes out alone (1.4.13): it can be pointed at, it stays while it is, and Escape sends it away.
 */
export function followSources(text: HTMLElement, card: HTMLElement): () => void {
  const watch = new AbortController();
  const { signal } = watch;
  let current: HTMLAnchorElement | null = null;
  let leaving = 0;
  let openedAt = 0;
  let isTouched = false;

  function place(): void {
    const about = current?.getClientRects()[0];
    if (!current || !about) return;
    const column = (current.closest('p, li, td, blockquote') ?? text).getBoundingClientRect();
    const bar = barRoom * proportion();
    const within: Box = {
      left: Math.max(margin, column.left),
      right: Math.min(
        innerWidth - margin,
        Math.max(column.right, column.left + 280 * proportion()),
      ),
      top: margin,
      bottom: innerHeight - bar - margin,
    };
    card.style.maxWidth = `${within.right - within.left}px`;
    const { width, height } = card.getBoundingClientRect();
    const { left, top, side, points } = placeCard(about, { width, height }, within);
    Object.assign(card.style, { left: `${left}px`, top: `${top}px` });
    card.style.setProperty('--points', `${points}px`);
    card.dataset['side'] = side;
  }

  function close(): void {
    clearTimeout(leaving);
    current?.removeAttribute('data-open');
    current = null;
    isTouched = false;
    if (card.matches(':popover-open')) card.hidePopover();
  }

  function open(number: HTMLAnchorElement): void {
    clearTimeout(leaving);
    if (number === current) return;
    const said = noteOf(number);
    if (!said) return;
    current?.removeAttribute('data-open');
    current = number;
    // Not yet: whoever opens it with a finger says so. What was left of the last one closed this one with its first touch
    isTouched = false;
    number.dataset['open'] = '';
    card.replaceChildren(said);
    if (!card.matches(':popover-open')) card.showPopover();
    openedAt = number.getBoundingClientRect().top;
    place();
  }

  function closeSoon(): void {
    clearTimeout(leaving);
    leaving = window.setTimeout(close, patience);
  }

  text.addEventListener(
    'pointerover',
    onlyMouse(({ target }) => {
      const number = numberIn(target);
      if (number) open(number);
    }),
    { signal },
  );
  text.addEventListener(
    'pointerout',
    onlyMouse(({ target }) => {
      if (numberIn(target)) closeSoon();
    }),
    { signal },
  );
  card.addEventListener(
    'pointerenter',
    () => {
      clearTimeout(leaving);
    },
    { signal },
  );
  card.addEventListener('pointerleave', onlyMouse(closeSoon), { signal });
  text.addEventListener(
    'focusin',
    ({ target }) => {
      const number = numberIn(target);
      if (number?.matches(':focus-visible')) open(number);
    },
    { signal },
  );
  text.addEventListener('focusout', closeSoon, { signal });
  // A finger cannot point: it opens the card, and what is written there leads where it has to. Safari does not say in a
  // click who pressed, so it is known from before
  let isFinger = false;
  text.addEventListener(
    'pointerdown',
    ({ pointerType }) => {
      isFinger = pointerType !== 'mouse';
    },
    { signal },
  );
  text.addEventListener(
    'click',
    (event) => {
      const number = numberIn(event.target);
      // With no press at all it is the keyboard, and it does want to go down
      if (!number || !isFinger || event.detail === 0) return;
      event.preventDefault();
      // Only what a finger opened is closed by a finger. Safari leaves a mouse of its own where the last touch was, and
      // when the page moves that one opens what gets under it, an instant before somebody touches it
      if (number === current && isTouched) {
        close();
        return;
      }
      open(number);
      isTouched = true;
    },
    { signal },
  );
  document.addEventListener(
    'pointerdown',
    ({ target }) => {
      if (target instanceof Node && !card.contains(target) && !numberIn(target)) close();
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    ({ key }) => {
      if (key === 'Escape') close();
    },
    { signal },
  );
  // With a finger on the page the line goes away, and the card would be over what comes next. It is asked where the line is
  // because a slow phone tells that the page moved when it has already stopped and somebody has pressed
  const follow = () => {
    if (!current) return;
    const gone = Math.abs(current.getBoundingClientRect().top - openedAt);
    if (isFinger && gone > near) close();
    else place();
  };
  window.addEventListener('scroll', follow, { passive: true, signal });
  window.addEventListener('resize', close, { signal });
  return () => {
    close();
    watch.abort();
  };
}
