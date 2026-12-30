/** Pixels. A small phone with its keyboard out, one lying down, or somebody who has made the letters four times bigger. */
const low = 400;

/**
 * Keeps a sheet above the keyboard of a phone. The page does not find out by itself: the keyboard
 * covers it without changing its height. With little room left there is none for who stands on top of the sheet, and it
 * is told that it is `low`. Returns how to stop.
 */
export function keepAboveTheKeyboard(sheet: HTMLElement): () => void {
  const visible = globalThis.visualViewport;
  if (!visible) return () => {};
  const place = () => {
    const covered = innerHeight - visible.height - visible.offsetTop;
    sheet.style.setProperty('--covered', `${Math.max(0, Math.round(covered))}px`);
    sheet.style.setProperty('--room', `${Math.round(visible.height)}px`);
    sheet.toggleAttribute('data-low', visible.height < low);
  };
  place();
  visible.addEventListener('resize', place);
  visible.addEventListener('scroll', place);
  return () => {
    visible.removeEventListener('resize', place);
    visible.removeEventListener('scroll', place);
  };
}
