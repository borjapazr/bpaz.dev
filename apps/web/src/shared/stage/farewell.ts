import { entranceMemory } from './entrance-memory.ts';

/** A letter of the title of a page, on its own, over everything. */
export interface LooseLetter {
  readonly element: SVGSVGElement;
  /** Where it was, in pixels. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const svg = 'http://www.w3.org/2000/svg';

let loose: readonly LooseLetter[] = [];

/** Copies each letter of the title that is on the screen exactly over itself. */
function loosenLetters(): LooseLetter[] {
  return [...document.querySelectorAll<SVGPathElement>('path[data-letter]')].flatMap((letter) => {
    const { x, y, width, height } = letter.getBoundingClientRect();
    if (y + height < 0 || y > innerHeight) return [];
    const box = letter.getBBox();
    const element = document.createElementNS(svg, 'svg');
    element.setAttribute('viewBox', `${box.x} ${-box.y - box.height} ${box.width} ${box.height}`);
    element.setAttribute('aria-hidden', 'true');
    element.dataset['loose'] = '';
    Object.assign(element.style, {
      left: `${x}px`,
      top: `${y}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
    const outline = document.createElementNS(svg, 'path');
    outline.setAttribute('d', letter.getAttribute('d') ?? '');
    // The outlines of a font grow upwards
    outline.setAttribute('transform', 'scale(1 -1)');
    element.append(outline);
    document.body.append(element);
    return [{ element, x, y, width, height }];
  });
}

type Press = Pick<MouseEvent, 'metaKey' | 'ctrlKey' | 'shiftKey'>;

/**
 * What was on the screen when the visitor left a page for the world. If the world is going to be
 * built, the title goes with them: its letters come loose now, before the page is gone, so that
 * there is never a moment without them.
 */
export const farewell = {
  say(event: Press): void {
    // To another tab: this page stays as it is
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    for (const { element } of loose) element.remove();
    loose = [];
    if (!entranceMemory.isDue()) return;
    loose = loosenLetters();
    document.documentElement.dataset['entrance'] = 'leaving';
  },
  /** Only once: whoever arrives later has not come from there. */
  take(): readonly LooseLetter[] {
    const taken = loose;
    loose = [];
    return taken;
  },
  /** Whoever took them goes away. React mounts twice while working, and then the second one wants them. */
  leave(letters: readonly LooseLetter[]): void {
    loose = letters;
    queueMicrotask(() => {
      if (loose !== letters) return;
      for (const { element } of letters) element.remove();
      loose = [];
    });
  },
};
