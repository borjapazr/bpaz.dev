/**
 * What is over the map and touches something else that is over it, with how many pixels. For `page.evaluate`, so it can only
 * use what is inside. Jen is not here: she stands on the bar.
 */
// It travels to the page as it is written, and there is nothing outside of it there
/* oxlint-disable unicorn/consistent-function-scoping */
export function onTopOfEachOther(): string[] {
  const nearest = 2;
  const pieces = {
    'the bar of the name': 'header[data-over="world"]',
    'the compass': 'main fieldset',
    'the card': 'main aside',
    'the bar of Jen': '[data-jen]',
  };
  interface Piece {
    readonly of: string;
    readonly box: DOMRect;
    readonly isRound: boolean;
  }
  const isPaper = (one: Element): boolean => {
    const { backgroundColor, borderTopWidth, display } = getComputedStyle(one);
    const isPainted = !backgroundColor.endsWith(', 0)') || Number.parseFloat(borderTopWidth) > 0;
    return display !== 'none' && isPainted && one.getBoundingClientRect().width > 12;
  };
  const all: Piece[] = Object.entries(pieces).flatMap(([of, where]) => {
    const whole = document.querySelector(where);
    if (!whole) return [];
    // The compass is round and has smaller ones around it: what is empty in its corners is of nobody
    const parts =
      of === 'the compass' ? [...(whole.parentElement?.querySelectorAll('*') ?? [])] : [whole];
    return parts.filter(isPaper).map((one) => ({
      of,
      box: one.getBoundingClientRect(),
      isRound: getComputedStyle(one).borderRadius === '50%',
    }));
  });
  const within = (value: number, least: number, most: number) =>
    Math.max(least, Math.min(value, most));
  const between = (one: Piece, other: Piece): number => {
    if (one.isRound) {
      const [x, y] = [one.box.x + one.box.width / 2, one.box.y + one.box.height / 2];
      const across = x - within(x, other.box.left, other.box.right);
      const along = y - within(y, other.box.top, other.box.bottom);
      return Math.hypot(across, along) - one.box.width / 2;
    }
    if (other.isRound) return between(other, one);
    return Math.max(
      one.box.left - other.box.right,
      other.box.left - one.box.right,
      one.box.top - other.box.bottom,
      other.box.top - one.box.bottom,
    );
  };
  return all.flatMap((one, index) =>
    all
      .slice(index + 1)
      .filter((other) => other.of !== one.of && between(one, other) < nearest)
      .map((other) => `${one.of} and ${other.of}: ${between(one, other).toFixed(1)}`),
  );
}
