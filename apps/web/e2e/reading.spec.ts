import { expect, type Locator, type Page, test } from '@playwright/test';

import { openJen } from './ask-jen.ts';

/** A little at a time, as people read. Without a wheel: the browser of an iPhone has none. */
async function readUntil(page: Page, stage: string): Promise<Locator> {
  const lit = page.locator('[data-lit]').filter({ hasText: stage });
  await expect(async () => {
    if ((await lit.count()) === 0) {
      await page.evaluate(() => {
        scrollBy(0, 40);
      });
    }
    await expect(lit).toBeAttached({ timeout: 100 });
  }).toPass({ intervals: [60], timeout: 20_000 });
  return lit;
}

test('the stage that is read is the one with the light (WEB-08)', async ({ page }) => {
  await page.goto('/es/about');
  await expect(await readUntil(page, 'Software Architect')).toHaveAttribute('data-spot', 'inditex');
  await expect(await readUntil(page, 'Entré de desarrollador')).toHaveAttribute(
    'data-spot',
    'plexus',
  );
  await expect(await readUntil(page, 'Gradiant')).toHaveAttribute('data-spot', 'citexvi');
  await expect(await readUntil(page, 'Universidade')).toHaveAttribute('data-spot', 'teleco');
});

test('with no room for the drawing, each stage brings its own picture', async ({ page }, {
  project,
}) => {
  test.skip(project.name !== 'phone', 'Only there the paper takes the whole screen');
  await page.goto('/es/about');
  const picture = (await readUntil(page, 'Software Architect')).locator('img');
  await expect(picture).toBeVisible();
  await expect
    .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBe(1000);
});

test('the feed, the profile and the articles are there for machines too (WEB-15)', async ({
  page,
  request,
}) => {
  await page.goto('/gl');
  const feed = await page.locator('link[type="application/rss+xml"]').getAttribute('href');
  const answer = await request.get(feed ?? '');
  expect(answer.headers()['content-type']).toContain('xml');
  expect(await answer.text()).toContain('<language>gl</language>');
  const data = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(data ?? '')).toMatchObject({ '@context': 'https://schema.org' });
});

test('what happens with the data is one step from anywhere she can be asked (SEC-04)', async ({
  page,
  context,
}) => {
  await page.goto('/es/writing');
  const conversation = await openJen(page);
  await conversation.getByRole('link', { name: 'Privacidad' }).click();
  await expect(page).toHaveURL(/\/es\/privacy$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacidad');
  expect(await context.cookies()).toEqual([]);
});
