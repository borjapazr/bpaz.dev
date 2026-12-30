/** Whoever has asked their computer for less movement. What moves is already in its place, and nothing travels. */
export function isCalm(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}
