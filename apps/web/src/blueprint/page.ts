import { proportion } from '../shared/stage/proportion.ts';
import { type Spot, spotOf } from './domain/spots.ts';
import { isViewName, type Milestone, type Opening } from './domain/view.ts';

/**
 * What a page tells the drawing. The slices do not know each other, so it is said with attributes:
 *
 * - `data-view`: which part of the map a section is about.
 * - `data-window`: the gaps that the page leaves for the drawing on a phone. The first one is the big one.
 * - `data-room`: the side that it leaves free on a computer.
 * - `data-wide`: something opaque that takes more than its side. The light only fits in what it leaves.
 * - `data-sheet`: opaque paper. The light looks for nothing under it.
 * - `data-spots`: a list whose items talk about something on the map, each with its `data-spot`.
 *   It says when it is shown: `read`, while somebody reads it; `point`, when it is pointed at, and
 *   `light`, the same but the drawing stays where it is and only the light goes.
 */
export interface Page {
  readonly milestones: readonly Milestone[];
  readonly gaps: readonly Opening[];
  readonly room: Element | null;
  readonly wide: Element | null;
  readonly paper: DOMRect | null;
  /** What is left at each side: a lot on a big screen, where the page stays in the middle. */
  readonly margin: number;
  /** How much bigger than on a laptop everything is. */
  readonly proportion: number;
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
  const main = document.querySelector('main');
  return {
    milestones: milestones(),
    gaps: gaps(),
    room: document.querySelector('[data-room]'),
    wide: document.querySelector('[data-wide]'),
    paper: document.querySelector('[data-sheet]')?.getBoundingClientRect() ?? null,
    proportion: proportion(),
    margin: main ? parseFloat(getComputedStyle(main).paddingInlineStart) : 0,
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
    // On a phone each section leaves a gap, and what it talks about has to be seen there
    const gap = element.querySelector('[data-window]')?.getBoundingClientRect();
    const box = gap && gap.height > 0 ? gap : element.getBoundingClientRect();
    return [{ view: name, centre: box.top + scrollY + box.height / 2 }];
  });
}

/** They only have a height on a phone. */
function gaps(): Opening[] {
  return [...document.querySelectorAll('[data-window]')].flatMap((element) => {
    const box = element.getBoundingClientRect();
    return box.height > 0
      ? [{ centre: box.top + scrollY + box.height / 2, height: box.height }]
      : [];
  });
}
