import type { Page } from '@playwright/test';

/** Somebody who has been here before: the map is already built, and nobody offers them the visit. */
export async function comesBack(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('entrance', 'seen');
    localStorage.setItem('visit', '["offered"]');
  });
}

/** On a phone, whoever comes for the map finds its card folded: it takes half of the screen. In any language. */
export async function openTheCard(page: Page): Promise<void> {
  const unfold = page.getByRole('button', { name: /^(?:Abrir l?a ficha|Open the card)$/ });
  if (await unfold.isVisible()) await unfold.click();
}
