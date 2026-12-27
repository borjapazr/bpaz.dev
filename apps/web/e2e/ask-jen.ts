import { expect, type Page } from '@playwright/test';

/** On a computer the field is in the bar. On a phone it is in the sheet that Jen opens. */
export async function openJen(page: Page) {
  const conversation = page.getByRole('dialog', { name: 'Jen, la urraca' });
  // The first press may come before the page is listening
  await expect(async () => {
    if (!(await conversation.isVisible())) {
      await page.getByRole('button', { name: 'Jen, la urraca' }).click();
    }
    await expect(conversation).toBeVisible({ timeout: 1000 });
  }).toPass();
  return conversation;
}

export async function askJen(page: Page, question: string): Promise<void> {
  await openJen(page);
  await page.getByRole('textbox', { name: 'Pregúntale a Jen' }).fill(question);
  await page.keyboard.press('Enter');
}
