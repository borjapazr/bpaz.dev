import type { Page } from '@playwright/test';

/** Somebody who has been here before: the map is already built, and nobody offers them the visit. */
export async function comesBack(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('entrance', 'seen');
    localStorage.setItem('visit', '["offered"]');
  });
}

/** On a phone, who has been here before finds the map with its card folded: it takes half of the screen. */
export async function openTheCard(page: Page): Promise<void> {
  const unfold = page.getByRole('button', { name: 'Abrir la ficha' });
  if (await unfold.isVisible()) await unfold.click();
}
