/** Who has just come back and still does not find it has a problem of another kind. In milliseconds. */
const justNow = 15_000;

function hasJustComeBack(): boolean {
  const [trip] = performance.getEntriesByType('navigation');
  return (
    trip instanceof PerformanceNavigationTiming &&
    trip.type === 'reload' &&
    performance.now() < justNow
  );
}

async function isServerThere(): Promise<boolean> {
  try {
    const { ok } = await fetch(location.href, { method: 'HEAD', cache: 'no-store' });
    return ok;
  } catch {
    return false;
  }
}

/**
 * A new version has gone out while somebody had the page open, and a piece that they have just asked for has another
 * name now. The page comes back with the new one, where they were. False if it was not that: there is no network, or it
 * has already been tried.
 */
export async function lookForNewerVersion(): Promise<boolean> {
  if (hasJustComeBack() || !(await isServerThere())) return false;
  location.reload();
  return true;
}
