/** What a visitor would see cut, out of the screen or over something else. Empty when all is in its place. */
export function outOfPlace(): string[] {
  const found = new Set<string>();
  // It runs in the page, where there is nothing of this file
  // oxlint-disable-next-line unicorn/consistent-function-scoping
  const name = (element: Element) =>
    `${element.tagName.toLowerCase()} «${(element.textContent ?? '').replaceAll(/\s+/g, ' ').trim().slice(0, 40)}»`;
  // Beside the notch it is on purpose: that is how the map gets under it
  const { dataset, scrollWidth } = document.documentElement;
  if (scrollWidth > innerWidth && dataset['besideTheNotch'] === undefined)
    found.add('the page is wider than the screen');

  // Whoever hides what does not fit cuts it. Whoever scrolls inside does not, and each side has its own way
  // oxlint-disable-next-line unicorn/consistent-function-scoping
  const roomFor = (element: Element) => {
    const room = { left: 0, right: innerWidth, top: -Infinity, bottom: Infinity };
    let [isAcross, isDown] = [false, false];
    for (let around: Element | null = element; around; around = around.parentElement) {
      if (around === document.body) break;
      const { overflowX, overflowY } = getComputedStyle(around);
      const edges = around.getBoundingClientRect();
      if (!isAcross && overflowX !== 'visible') {
        isAcross = true;
        const isCut = overflowX === 'hidden' || overflowX === 'clip';
        [room.left, room.right] = isCut ? [edges.left, edges.right] : [-Infinity, Infinity];
      }
      if (!isDown && overflowY !== 'visible') {
        isDown = true;
        if (overflowY === 'hidden' || overflowY === 'clip')
          [room.top, room.bottom] = [edges.top, edges.bottom];
      }
    }
    return room;
  };
  // oxlint-disable-next-line unicorn/consistent-function-scoping
  const isSeen = (element: Element) =>
    element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    !element.closest('.visually-hidden, .skip-link') &&
    getComputedStyle(element).clipPath === 'none';

  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (texts.nextNode()) {
    const text = texts.currentNode;
    const element = text.parentElement;
    if (!text.textContent?.trim() || !element || !isSeen(element)) continue;
    const room = roomFor(element);
    // Three dots say that there is more, and they are there on purpose
    const isShortened = getComputedStyle(element).textOverflow === 'ellipsis';
    range.selectNodeContents(text);
    // Over the letters and under them there is some air that belongs to the line, and nobody misses it
    const air = Number.parseFloat(getComputedStyle(element).fontSize) * 0.16;
    for (const { left, right, top, bottom, width } of range.getClientRects()) {
      if (width <= 1) continue;
      const isCut = right > room.right + 1 || left < room.left - 1;
      if (isCut && !isShortened) found.add(`cut: ${name(element)}`);
      const isInside = bottom > room.top && top < room.bottom;
      if (isInside && (top + air < room.top || bottom - air > room.bottom))
        found.add(`cut from above or from below: ${name(element)}`);
    }
  }

  // A button that only has a drawing says nothing with letters, and a long title can push it out of its box
  for (const drawing of document.querySelectorAll(':is(a[href], button) svg')) {
    const pressed = drawing.closest('a[href], button');
    if (!pressed || !isSeen(drawing)) continue;
    const room = roomFor(pressed);
    const { left, right, width } = drawing.getBoundingClientRect();
    if (width > 1 && (right > room.right + 1 || left < room.left - 1))
      found.add(`cut: button «${pressed.getAttribute('aria-label') ?? pressed.textContent ?? ''}»`);
  }

  for (const row of document.querySelectorAll('header, [data-settings], ul[data-spots] a')) {
    const parts = [...row.children].filter((part) => part.checkVisibility());
    const boxes = parts.map((part) => part.getBoundingClientRect());
    for (const [index, one] of boxes.entries()) {
      for (const [other, next] of boxes.entries()) {
        if (other <= index) continue;
        const across = Math.min(one.right, next.right) - Math.max(one.left, next.left);
        const down = Math.min(one.bottom, next.bottom) - Math.max(one.top, next.top);
        if (across > 1 && down > 1) found.add(`one over another: ${name(row)}`);
      }
    }
  }
  return [...found];
}
