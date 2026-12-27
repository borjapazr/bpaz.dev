import type { Answer } from '@bpaz/contracts';
import { expect, type Page, type Request } from '@playwright/test';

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

/** What the assistant sends when a model takes part, as AG-UI: a line for each event. */
export async function answerWith(
  page: Page,
  answer: Omit<Answer, 'source'>,
  isReady: Promise<void> = Promise.resolve(),
): Promise<Request[]> {
  const asked: Request[] = [];
  const events = [
    { type: 'RUN_STARTED' },
    { type: 'TEXT_MESSAGE_START' },
    { type: 'TEXT_MESSAGE_CONTENT', delta: answer.text },
    { type: 'TEXT_MESSAGE_END' },
    { type: 'RUN_FINISHED', result: { ...answer, source: 'model' } },
  ];
  await page.route('**/api/agent', async (route) => {
    asked.push(route.request());
    await isReady;
    await route.fulfill({
      contentType: 'text/event-stream',
      body: events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(''),
    });
  });
  return asked;
}
