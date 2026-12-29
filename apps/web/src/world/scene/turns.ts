/** Milliseconds that somebody can work without letting the page breathe. Half of what a finger notices, and of a slow phone. */
const most = 7;

/** Lets the page answer to whoever has pressed something, and goes on. */
export function nextTurn(): Promise<void> {
  const { scheduler } = globalThis as { scheduler?: { yield?: () => Promise<void> } };
  if (scheduler?.yield) return scheduler.yield();
  return new Promise((resolve) => {
    setTimeout(resolve);
  });
}

/** For whoever has many small things to do in a row: it is called after each one, and only stops when it is time to. */
export function createTurns(): () => Promise<void> | undefined {
  let since = performance.now();
  return () => {
    if (performance.now() - since < most) return undefined;
    return (async () => {
      await nextTurn();
      since = performance.now();
    })();
  };
}
