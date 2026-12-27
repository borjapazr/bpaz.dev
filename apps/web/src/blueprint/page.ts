import { type Spot, spotOf } from './domain/spots.ts';
import { isViewName, type Milestone, type Opening } from './domain/view.ts';

/**
 * What a page tells the drawing. The slices do not know each other, so it is said with attributes:
 *
 * - `data-view`: which part of the map a section is about.
 * - `data-window`: the gap that the page leaves for the drawing on a phone.
 * - `data-room`: the side that it leaves free on a computer.
 * - `data-sheet`: opaque paper. The light looks for nothing under it.
 * - `data-spots`: a list whose items talk about something on the map, each with its `data-spot`.
 *   It says when it is shown: `read`, while somebody reads it; `point`, when it is pointed at, and
 *   `light`, the same but the drawing stays where it is and only the light goes.
 */
export interface Page {
  readonly milestones: readonly Milestone[];
  readonly gap: Opening | null;
  readonly room: Element | null;
  readonly paper: DOMRect | null;
  /** What is shown while it is read, with its place on the page. */
  readonly texts: readonly ReadText[];
}

export interface ReadText {
  readonly element: HTMLElement;
  readonly spot: Spot;
  readonly top: number;
  readonly bottom: number;
}

export function readPage(): Page {
  return {
    milestones: milestones(),
    gap: gap(),
    room: document.querySelector('[data-room]'),
    paper: document.querySelector('[data-sheet]')?.getBoundingClientRect() ?? null,
    texts: [...document.querySelectorAll<HTMLElement>('[data-spots="read"] [data-spot]')].flatMap(
      (element) => {
        const spot = spotOf(element.dataset['spot']);
        const { top, bottom } = element.getBoundingClientRect();
        return spot ? [{ element, spot, top: top + scrollY, bottom: bottom + scrollY }] : [];
      },
    ),
  };
}

function milestones(): Milestone[] {
  return [...document.querySelectorAll<HTMLElement>('[data-view]')].flatMap((element) => {
    const name = element.dataset['view'];
    if (!isViewName(name)) return [];
    const box = element.getBoundingClientRect();
    return [{ view: name, centre: box.top + scrollY + box.height / 2 }];
  });
}

/** It only has a height on a phone. */
function gap(): Opening | null {
  const box = document.querySelector('[data-window]')?.getBoundingClientRect();
  return box && box.height > 0
    ? { centre: box.top + scrollY + box.height / 2, height: box.height }
    : null;
}
