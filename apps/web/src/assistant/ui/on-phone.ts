/** The same width as the style sheets. Under it the conversation is a sheet over the page. */
const phone = '(width <= 760px)';

export function onPhone(): boolean {
  return matchMedia(phone).matches;
}
