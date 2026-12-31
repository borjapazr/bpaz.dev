/**
 * Whoever presses another link while the page is still changing skips what was left of that change. It is what they want,
 * and the browser tells it as an error, in a promise that the router leaves without looking at.
 */
export function forgiveSkippedChanges(): void {
  if (typeof document === 'undefined' || !('startViewTransition' in document)) return;
  const start = document.startViewTransition.bind(document);
  document.startViewTransition = (change) => {
    const transition = start(change);
    transition.ready.catch(() => {});
    return transition;
  };
}
