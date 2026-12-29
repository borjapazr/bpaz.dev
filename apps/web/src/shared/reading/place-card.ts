export interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

interface Placed {
  readonly left: number;
  readonly top: number;
  /** On which side of what it talks about. */
  readonly side: 'below' | 'above';
  /** Where its corner points to that, from its left edge. */
  readonly points: number;
}

/** From the number to its card. */
const gap = 9;
/** The corner of the card is round, and what points does not come out of it. */
const corner = 16;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/**
 * Where a card goes that says something about a word: under it and in its middle, moved only as much as it needs to be
 * whole. Over it when there is no room below. It never covers what it talks about.
 */
export function placeCard(
  about: Box,
  card: { readonly width: number; readonly height: number },
  within: Box,
): Placed {
  const middle = (about.left + about.right) / 2;
  const left = clamp(middle - card.width / 2, within.left, within.right - card.width);
  const below = about.bottom + gap;
  const above = about.top - gap - card.height;
  const side = below + card.height > within.bottom && above >= within.top ? 'above' : 'below';
  return {
    left,
    top: side === 'below' ? below : above,
    side,
    points: clamp(middle - left, corner, card.width - corner),
  };
}
