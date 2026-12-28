/** Letters per second of who tells something with no hurry, and of whom has a lot waiting to be told. */
const calm = 58;
const catchesUp = 1.9;

/**
 * How many letters have been told after some seconds more. The answer arrives in lumps, a few words now
 * and a paragraph later: it is told at an even pace, a bit faster the more there is waiting.
 */
export function toldAfter(told: number, length: number, seconds: number): number {
  const waiting = Math.max(0, length - told);
  return Math.min(length, told + Math.max(calm, waiting * catchesUp) * seconds);
}

/** The words of a text, with the spaces that follow them, and where each one begins. */
export function wordsOf(text: string): readonly { readonly word: string; readonly from: number }[] {
  return [...text.matchAll(/\S+\s*/g)].map(({ 0: word, index }) => ({ word, from: index }));
}
