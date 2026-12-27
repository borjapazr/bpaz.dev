/** The oldest secret of all. From a game of 1986. */
export const oldCode = [
  'arrowup',
  'arrowup',
  'arrowdown',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'arrowleft',
  'arrowright',
  'b',
  'a',
] as const;

/**
 * How much of the code is right after one more key. A mistake may be the beginning of another try:
 * three times up is still two times up.
 */
export function nextStep(done: number, key: string, code: readonly string[] = oldCode): number {
  const pressed = key.toLowerCase();
  if (pressed === code[done]) return done + 1;
  const tried = [...code.slice(0, done), pressed];
  for (let length = Math.min(done, code.length); length > 0; length--) {
    const end = tried.slice(tried.length - length);
    if (end.every((one, index) => one === code[index])) return length;
  }
  return 0;
}
