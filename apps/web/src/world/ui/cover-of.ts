import { onPhone } from '../../shared/ui/on-phone.ts';
import type { Cover } from '../scene/run-world.ts';

/** What the bar of the top takes on a phone, with its margin. */
const topOnPhone = 54;
/** Under this height a card is only its title, and leaves the map alone. */
const title = 70;

/** A short card leaves the map free under it, so it does not take all of its side. */
const besideShort = 0.75;

/** How much of the map the card hides. On a phone it is below, and on a computer on the right. */
export function coverOf(card: HTMLElement): Cover {
  const { top, right, width, height } = card.getBoundingClientRect();
  if (onPhone()) return { top: topOnPhone, right: 0, bottom: innerHeight - top };
  const margin = innerWidth - right;
  if (card.dataset['short'] === 'true' && card.dataset['folded'] !== 'true') {
    // Low, but it stays: what is being told goes next to it, and not half behind
    return { top: 0, right: (width + margin * 2) * besideShort, bottom: 0 };
  }
  const full = innerHeight - top * 2 - title;
  const open = Math.min(1, Math.max(0, (height - title) / Math.max(1, full - title)));
  return { top: 0, right: (width + margin * 2) * open, bottom: 0 };
}
