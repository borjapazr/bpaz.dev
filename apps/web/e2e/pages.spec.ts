import { AxeBuilder } from '@axe-core/playwright';
import { surfaceWith } from '@bpaz/contracts';
import { expect, type Page, test } from '@playwright/test';

import { answerWith, askJen, openJen } from './ask-jen.ts';

async function accessibilityErrorsOf(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`);
}

const pages = [
  '/es',
  '/gl/escritos',
  '/en/about',
  '/es/mundo/antenna',
  '/es/mundo/vigo?tour=guided',
  '/es/mundo?open=parchment',
  '/gl/como-esta-feita',
  '/en/privacy',
];

for (const path of pages) {
  test(`${path} has no accessibility errors (A11-01)`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    expect(await accessibilityErrorsOf(page)).toEqual([]);
  });

  test(`${path} never scrolls sideways`, async ({ page }) => {
    await page.goto(path);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBe(0);
  });
}

test('the conversation with Jen has no accessibility errors (A11-01)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/es');
  const conversation = await openJen(page);
  expect(await accessibilityErrorsOf(page)).toEqual([]);
  await answerWith(page, {
    text: 'Así fue.',
    citations: [{ id: 'stage:Inditex', title: 'Inditex', href: '/es/quien-soy' }],
    surface: surfaceWith('one', {
      component: 'Timeline',
      stages: [{ title: 'Inditex', when: 'Desde 2026', place: 'arteixo' }],
    }),
    next: ['¿Y antes?'],
  });
  await askJen(page, 'cuéntame su trayectoria');
  await expect(conversation.getByRole('button', { name: '¿Y antes?' })).toBeVisible();
  expect(await accessibilityErrorsOf(page)).toEqual([]);
});

test('a page is complete without JavaScript (WEB-14)', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/es/mundo/santiago');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Santiago');
  await expect(page.getByText('Plexus Tech, de 2016 a 2026')).toBeVisible();
  await context.close();
});

test('every page says where it is in the other languages', async ({ page }) => {
  await page.goto('/gl/quen-son');
  await expect(page.locator('html')).toHaveAttribute('lang', 'gl');
  await expect(page.locator('link[hreflang="en"]')).toHaveAttribute(
    'href',
    'https://bpaz.dev/en/about',
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://bpaz.dev/gl/quen-son',
  );
});

test('an address that does not exist says so', async ({ page }) => {
  await page.goto('/es/mundo/atlantis');
  await expect(page.getByRole('heading', { name: 'Aquí no hay nada' })).toBeVisible();
});
