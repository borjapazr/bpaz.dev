import { expect, type Page } from '@playwright/test';

/** Somebody who has been here before: the map is already built, and nobody offers them the visit. */
export async function comesBack(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('entrance', 'seen');
    localStorage.setItem('visit', '["offered"]');
  });
}

/**
 * On a phone, whoever comes for the map finds its card folded: it takes half of the screen. In any language. It comes
 * with the map, so it has to be waited for: asked too soon, its button is not there and the card seems to be open.
 */
export async function openTheCard(page: Page): Promise<void> {
  const card = page.locator('[data-folded]');
  await expect(card).toBeVisible();
  if ((await card.getAttribute('data-folded')) === 'false') return;
  await page.getByRole('button', { name: /^(?:Abrir l?a ficha|Open the card)$/ }).click();
  await expect(card).toHaveAttribute('data-folded', 'false');
}
