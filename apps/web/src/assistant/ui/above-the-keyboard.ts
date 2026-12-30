/** Pixels. A small phone with its keyboard out, one lying down, or somebody who has made the letters four times bigger. */
const low = 400;

/**
 * Keeps a sheet above the keyboard of a phone. The page does not find out by itself: the keyboard
 * covers it without changing its height. With little room left there is none for who stands on top of the sheet, and it
 * is told that it is `low`. Returns how to stop.
 *
 * Safari lets see what is behind its bar and its keyboard, and there it only draws what is of the page: whatever is fixed
 * is cut before, also when it goes on. So the sheet goes on in the page, as `ground`, from where it ends.
 */
export function keepAboveTheKeyboard(sheet: HTMLElement, groundStyle: string): () => void {
  const visible = globalThis.visualViewport;
  if (!visible) return () => {};
  const ground = document.createElement('div');
  ground.className = groundStyle;
  document.body.append(ground);
  const place = () => {
    const covered = innerHeight - visible.height - visible.offsetTop;
    sheet.style.setProperty('--covered', `${Math.max(0, Math.round(covered))}px`);
    sheet.style.setProperty('--room', `${Math.round(visible.height)}px`);
    sheet.toggleAttribute('data-low', visible.height < low);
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
    ground.remove();
  };
}
