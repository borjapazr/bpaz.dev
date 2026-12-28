import type { Page } from '@playwright/test';

/** Somebody who has been here before: the map is already built, and nobody offers them the visit. */
export async function comesBack(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('entrance', 'seen');
    localStorage.setItem('visit', '["offered"]');
    // Nobody is listening, and the machines of CI have enough with the map
    localStorage.setItem('sound', 'off');
  });
}
