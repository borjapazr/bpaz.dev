/**
 * What an eye would not forgive, on whatever page is open. It runs inside the page, where there is nothing of this file.
 * What `apps/web/e2e/out-of-place.ts` looks for is not here: both are asked together.
 */
export function faultsOfThePage(): string[] {
  const found = new Set<string>();
  // oxlint-disable-next-line unicorn/consistent-function-scoping
  const name = (element: Element) => {
    const said = element.getAttribute('aria-label') ?? element.textContent ?? '';
    return `${element.tagName.toLowerCase()} «${said.replaceAll(/\s+/g, ' ').trim().slice(0, 36)}»`;
  };
  // oxlint-disable-next-line unicorn/consistent-function-scoping
  const isSeen = (element: Element) =>
    element.checkVisibility({ opacityProperty: true, visibilityProperty: true });

  // Two things that float and one is over the other. What takes the whole screen is what is behind them
  const floating = [...document.querySelectorAll('body *')].filter((element) => {
    if (getComputedStyle(element).position !== 'fixed' || !isSeen(element)) return false;
    const { width, height } = element.getBoundingClientRect();
    return width > 4 && height > 4 && width * height < innerWidth * innerHeight * 0.8;
  });
  for (const [index, one] of floating.entries()) {
    for (const other of floating.slice(index + 1)) {
      if (one.contains(other) || other.contains(one)) continue;
      const [a, b] = [one.getBoundingClientRect(), other.getBoundingClientRect()];
      const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (across > 2 && down > 2) found.add(`one over another: ${name(one)} and ${name(other)}`);
    }
  }

  // What is too small for a finger and has something else next to it. A word inside a text is as big as its text
  const targets = [...document.querySelectorAll('a[href], button, summary, input, select')]
    .filter((one) => isSeen(one) && !one.closest('p, li p, figcaption, td, .visually-hidden'))
    .filter((one) => !one.matches('.visually-hidden, .skip-link, [data-footnote-backref]'))
    .map((one) => ({ one, box: one.getBoundingClientRect() }))
    .filter(({ box }) => box.width > 0 && box.height > 0);
  const finger = 24;
  for (const { one, box } of targets) {
    if (box.width >= finger && box.height >= finger) continue;
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const isCrowded = targets.some(({ one: other, box: next }) => {
      if (other === one || other.contains(one) || one.contains(other)) return false;
      const across = Math.max(next.left - x, x - next.right, 0);
      const down = Math.max(next.top - y, y - next.bottom, 0);
      return Math.hypot(across, down) < finger / 2;
    });
    if (isCrowded)
      found.add(`too small: ${name(one)}, ${Math.round(box.width)} × ${Math.round(box.height)}`);
  }

  for (const button of document.querySelectorAll('a[href], button')) {
    const pictures = [...button.querySelectorAll('img')].map(({ alt }) => alt);
    const says = [button.textContent, button.getAttribute('aria-label'), ...pictures]
      .join('')
      .trim();
    if (isSeen(button) && says === '') found.add(`says nothing: ${button.outerHTML.slice(0, 80)}`);
  }
  for (const picture of document.images)
    if (picture.complete && picture.naturalWidth === 0) found.add(`no picture: ${picture.src}`);
  const ids = new Map<string, number>();
  for (const { id } of document.querySelectorAll('[id]')) ids.set(id, (ids.get(id) ?? 0) + 1);
  for (const [id, times] of ids) if (times > 1) found.add(`the same id ${times} times: ${id}`);
  return [...found];
}
