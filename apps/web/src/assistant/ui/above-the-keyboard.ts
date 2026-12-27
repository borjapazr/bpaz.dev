/**
 * Keeps a sheet above the keyboard of a phone. The page does not find out by itself: the keyboard
 * covers it without changing its height. Returns how to stop.
 */
export function keepAboveTheKeyboard(sheet: HTMLElement): () => void {
  const visible = globalThis.visualViewport;
  if (!visible) return () => {};
  const place = () => {
    const covered = innerHeight - visible.height - visible.offsetTop;
    sheet.style.setProperty('--covered', `${Math.max(0, Math.round(covered))}px`);
    sheet.style.setProperty('--room', `${Math.round(visible.height)}px`);
  };
  place();
  visible.addEventListener('resize', place);
  visible.addEventListener('scroll', place);
  return () => {
    visible.removeEventListener('resize', place);
    visible.removeEventListener('scroll', place);
  };
}
