import { proportion } from '../../shared/stage/proportion.ts';
import { isLyingDown, onPhone } from '../../shared/ui/on-phone.ts';
import type { Cover } from '../scene/world.ts';

/** What the bar of the top takes on a phone, with its margin. Installed, it is lower: it lets the camera of the phone by. */
const underTheBar = () =>
  document.querySelector('header[data-over="world"]')?.getBoundingClientRect().bottom ?? 54;

/** A short card leaves the map free under it, so it does not take all of its side. */
const besideShort = 0.75;

const heightOf = (part: Element | null | undefined) => part?.scrollHeight ?? 0;

/** How much of the map the card hides. On a phone that stands up it is below, and anywhere else on the right. */
export function coverOf(card: HTMLElement): Cover {
  const { top, right, height } = card.getBoundingClientRect();
  if (onPhone() && !isLyingDown())
    return { top: underTheBar(), right: 0, bottom: innerHeight - top, beside: 0 };
  const margin = innerWidth - right;
  // From folded, which is all but its text, to as high as it wants to be, or can
  const text = card.querySelector('[data-part="text"]');
  const folded = [...card.children].reduce(
    (sum, part) => sum + (part === text ? 0 : heightOf(part)),
    0,
  );
  const whole = Math.min(folded + heightOf(text), innerHeight - top * 2 - 70 * proportion());
  const open = Math.min(1, Math.max(0, (height - folded - 4) / Math.max(1, whole - folded - 4)));
  const share = card.dataset['short'] === 'true' && !isLyingDown() ? besideShort : 1;
  const beside = (widthOpen() + margin * 2) * open;
  return { top: 0, right: beside * share, bottom: 0, beside };
}

/**
 * While it folds it is narrower, but what it takes from the map is what it had. The same as in `WorldCard.module.css`: on a
 * phone lying down it has almost half of the screen.
 */
function widthOpen(): number {
  const [most, part] = isLyingDown() ? [340, 0.44] : [384 * proportion(), 0.34];
  return Math.min(most, innerWidth * part);
}
