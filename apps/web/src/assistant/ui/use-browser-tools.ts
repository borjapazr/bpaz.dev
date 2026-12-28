import { useEffect, useEffectEvent } from 'react';

import type { Site } from '../webmcp/browser-tools.ts';
import { findToolHost } from '../webmcp/tool-host.ts';

/** Lets the agent of the browser use the page, when there is one. */
export function useBrowserTools(site: Site): void {
  const now = useEffectEvent(() => site);

  useEffect(() => {
    const host = findToolHost();
    if (!host) return;
    const leaving = new AbortController();
    async function offer(to: NonNullable<typeof host>) {
      const [{ browserTools }, { offerTools }] = await Promise.all([
        import('../webmcp/browser-tools.ts'),
        import('../webmcp/offer-tools.ts'),
      ]);
      await offerTools(
        to,
        browserTools(() => now()),
        leaving.signal,
      );
    }
    // It is still changing: if it does not work, the page has to be the same as always. What fails in an effect takes
    // all of the page with it, and somebody with the newest browser would be left with nothing
    const offered = offer(host).catch(() => {});
    try {
      (host.toolManager ?? host.modelContext)?.waitForToolsUntil?.(offered);
    } catch {
      // The tools are there all the same, a moment later
    }
    return () => {
      leaving.abort();
    };
  }, []);
}
