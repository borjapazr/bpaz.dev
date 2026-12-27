import { onPhone } from '../../shared/ui/on-phone.ts';
import type { Cover } from '../scene/run-world.ts';

/** What the bar of the top takes on a phone, with its margin. */
const topOnPhone = 54;
/** Under this height a card is only its title, and leaves the map alone. */
const title = 70;

/** How much of the map the card hides. On a phone it is below, and on a computer on the right. */
export function coverOf(card: HTMLElement): Cover {
  const { top, right, width, height } = card.getBoundingClientRect();
  if (onPhone()) return { top: topOnPhone, right: 0, bottom: innerHeight - top };
  const full = innerHeight - top * 2 - title;
  const open = Math.min(1, Math.max(0, (height - title) / Math.max(1, full - title)));
  const margin = innerWidth - right;
  return { top: 0, right: (width + margin * 2) * open, bottom: 0 };
}
