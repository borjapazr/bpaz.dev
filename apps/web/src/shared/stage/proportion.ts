/** What a letter of the page takes on a laptop, in pixels. */
const onLaptop = 16;

/**
 * How much bigger than on a laptop everything is on this screen: 1 there and on anything smaller. The styles have it already
 * (`build/in-proportion.ts`). This is for what is measured in code.
 */
export function proportion(): number {
  return parseFloat(getComputedStyle(document.documentElement).fontSize) / onLaptop;
}
