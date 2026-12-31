import type { Page } from '@playwright/test';

declare global {
  // eslint-disable-next-line no-var -- it is how a global is declared
  var when: Partial<Record<string, number>>;
}

/** Milliseconds since 1970, with decimals: the same clock here and inside of the page. */
export const clock = (): number => performance.timeOrigin + performance.now();

/**
 * It runs inside the page before anything of it, and writes down when the map changes its state. Who waits for something
 * from outside only looks now and then, up to half a second apart, and that was measured as if somebody had waited it.
 */
export function noteWhen(): void {
  globalThis.when = {};
  new MutationObserver((changes) => {
    for (const { target } of changes) {
      const state = target instanceof HTMLElement ? target.dataset['state'] : undefined;
      if (state) globalThis.when[state] ??= performance.timeOrigin + performance.now();
    }
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-state'] });
}

/** Waits for the map, and says when it could be moved and when all of it was there. */
export async function whenItOpened(
  page: Page,
  timeout: number,
): Promise<{ readonly ready: number; readonly complete: number }> {
  await page.locator('[data-state="complete"]').waitFor({ state: 'attached', timeout });
  return page.evaluate(() => {
    const complete = globalThis.when['complete'] ?? Number.NaN;
    // On a phone everything comes together, and there is nothing in between
    return { ready: globalThis.when['ready'] ?? complete, complete };
  });
}
