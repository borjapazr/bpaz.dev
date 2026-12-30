/** Pixels. A small phone with its keyboard out, one lying down, or somebody who has made the letters four times bigger. */
const low = 400;

interface Behind {
  /** What darkens the page. */
  readonly veil: string;
  /** The sheet itself, that goes on under where it ends. */
  readonly ground: string;
}

/**
 * Keeps a sheet above the keyboard of a phone. The page does not find out by itself: the keyboard
 * covers it without changing its height. With little room left there is none for who stands on top of the sheet, and it
 * is told that it is `low`. Returns how to stop.
 *
 * What is behind it is of the page, and not fixed. Safari lets see what is under its bar and its keyboard, and there it
 * only draws what is of the page. And if at the foot of the screen it finds something fixed when it looks, it paints all
 * of that with its colour: it looked while the sheet was coming up, found the veil, and left it under a white sheet.
 */
export function keepAboveTheKeyboard(sheet: HTMLElement, behind: Behind): () => void {
  const visible = globalThis.visualViewport;
  if (!visible) return () => {};
  const [veil, ground] = [behind.veil, behind.ground].map((style) => {
    const part = document.createElement('div');
    part.className = style;
    document.body.append(part);
    return part;
  });
  const place = () => {
    const covered = innerHeight - visible.height - visible.offsetTop;
    sheet.style.setProperty('--covered', `${Math.max(0, Math.round(covered))}px`);
    sheet.style.setProperty('--room', `${Math.round(visible.height)}px`);
    sheet.toggleAttribute('data-low', visible.height < low);
    if (!veil || !ground) return;
    veil.style.top = `${Math.round(visible.pageTop)}px`;
    ground.style.top = `${Math.round(visible.pageTop + visible.height)}px`;
    ground.style.left = `${Math.round(scrollX + sheet.offsetLeft)}px`;
    ground.style.width = `${sheet.offsetWidth}px`;
  };
  place();
  visible.addEventListener('resize', place);
  visible.addEventListener('scroll', place);
  addEventListener('scroll', place, { passive: true });
  return () => {
    visible.removeEventListener('resize', place);
    visible.removeEventListener('scroll', place);
    removeEventListener('scroll', place);
    veil?.remove();
    ground?.remove();
  };
}
