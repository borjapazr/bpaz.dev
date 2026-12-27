/**
 * The world opens from what was pressed and closes over what was pressed, so the style sheet has to
 * know where that was. Returns how to stop listening.
 */
export function rememberPresses(): () => void {
  const { style } = document.documentElement;
  const remember = ({ clientX, clientY }: PointerEvent) => {
    style.setProperty('--press-x', `${clientX}px`);
    style.setProperty('--press-y', `${clientY}px`);
  };
  addEventListener('pointerdown', remember, { capture: true, passive: true });
  return () => {
    removeEventListener('pointerdown', remember, { capture: true });
  };
}
