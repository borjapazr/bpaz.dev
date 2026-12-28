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
  '/gl/writing',
  '/en/about',
  '/es/world/antenna',
  '/es/world/vigo?tour=guided',
  '/es/world?open=parchment',
  '/gl/making',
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
    citations: [{ id: 'stage:Inditex', title: 'Inditex', href: '/es/about' }],
    surface: surfaceWith('one', {
      component: 'Timeline',
      stages: [{ title: 'Inditex', when: 'Desde 2026', place: 'inditex' }],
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
  await page.goto('/es/world/plexus');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plexus');
  await expect(page.getByText('Plexus Tech, de 2016 a 2026')).toBeVisible();
  await context.close();
});

test('every page says where it is in the other languages', async ({ page }) => {
  await page.goto('/gl/about');
  await expect(page.locator('html')).toHaveAttribute('lang', 'gl');
  await expect(page.locator('link[hreflang="en"]')).toHaveAttribute(
    'href',
    'https://bpaz.dev/en/about',
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://bpaz.dev/gl/about',
  );
});

test('an address that does not exist says so', async ({ page }) => {
  await page.goto('/es/world/atlantis');
  await expect(page.getByRole('heading', { name: 'Aquí no hay nada' })).toBeVisible();
});

test('the trailer waits until somebody presses, and then it plays (PRJ-03)', async ({ page }) => {
  const films: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('.mp4')) films.push(request.url());
  });
  await page.goto('/es');
  const way = page.getByRole('link', { name: 'Ver el tráiler' });
  await way.scrollIntoViewIfNeeded();
  await expect(way.locator('img')).toHaveJSProperty('complete', true);
  expect(films).toEqual([]);

  await way.click();
  const film = page.getByLabel('El tráiler');
  await expect(film).toBeFocused();
  await expect.poll(() => films.length).toBeGreaterThan(0);
  // Each one gets the film with the shape of its screen
  const isTall = (page.viewportSize()?.width ?? 0) < 760;
  expect(films[0]).toMatch(isTall ? /trailer-tall\.(?:av1\.)?mp4$/ : /trailer\.(?:av1\.)?mp4$/);
  // Having it is not seeing it: a browser that cannot play the light one has to end with the other
  await expect
    .poll(() => film.evaluate((video: HTMLVideoElement) => video.videoWidth))
    .toBeGreaterThan(0);
  // Asking for it is not enough: the build once wrote it as text, and it could not be opened
  const file = await page.request.get(films[0] ?? '');
  expect((await file.body()).toString('latin1', 0, 5000)).toContain('moov');
});
