/** The same width as the style sheets. Under it, panels are sheets that come from below. */
const phone = '(width <= 760px)';

export function onPhone(): boolean {
  return matchMedia(phone).matches;
}
