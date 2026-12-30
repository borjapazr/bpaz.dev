/** The same width as the style sheets. Under it, panels are sheets that come from below. */
export const phone = '(width <= 760px)';

export function onPhone(): boolean {
  return matchMedia(phone).matches;
}

/** The same as in the style sheets too: a phone on its side has its card at one side of the map, and not under it. */
export function isLyingDown(): boolean {
  return matchMedia('(height <= 520px) and (orientation: landscape)').matches;
}
