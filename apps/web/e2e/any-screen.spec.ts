import { expect, test } from '@playwright/test';

import { openJen } from './ask-jen.ts';
import { outOfPlace } from './out-of-place.ts';

/** From the smallest phone to a screen that takes the whole desk, lying down too, and each side of every jump of the design. */
const screens = [
  [320, 568],
  [360, 740],
  [390, 844],
  [760, 1000],
  [761, 1000],
  [844, 390],
  [1080, 810],
  [1081, 810],
  [1280, 720],
  [1470, 830],
  [1920, 1080],
  [3440, 1440],
] as const;

for (const address of [
  '/es',
  '/en',
  '/es/writing',
  '/es/writing/abliterated-models',
  '/es/writing/how-this-site-was-made',
  '/es/about',
  '/es/making',
  '/gl/connect',
  '/es/privacy',
]) {
  test(`nothing is cut nor out of its place in ${address}, whatever the screen (DEV-01)`, async ({
    page,
  }, { project }) => {
    test.skip(project.name !== 'computer', 'Every size is tried here');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(address);
    await page.evaluate(() => document.fonts.ready);
    for (const [width, height] of screens) {
      /* oxlint-disable no-await-in-loop -- one after another */
      await page.setViewportSize({ width, height });
      expect(await page.evaluate(outOfPlace), `at ${width} × ${height}`).toEqual([]);
      /* oxlint-enable no-await-in-loop */
    }
  });
}

test('the way into the world is over the bar on every phone, also lying down (DEV-01)', async ({
  page,
}, { project }) => {
  test.skip(project.name !== 'computer', 'Every size is tried here');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [568, 320],
    [667, 375],
    [844, 390],
    [932, 430],
  ] as const) {
    for (const locale of ['es', 'gl', 'en']) {
      /* oxlint-disable no-await-in-loop -- one after another */
      await page.setViewportSize({ width, height });
      await page.goto(`/${locale}`);
      const [button, bar] = await Promise.all([
        page.locator('main [data-way]').first().boundingBox(),
        page.locator('[data-jen]').boundingBox(),
      ]);
      if (!button || !bar) throw new Error('Nothing is seen');
      expect(button.y + button.height, `${locale} at ${width} × ${height}`).toBeLessThanOrEqual(
        bar.y,
      );
      /* oxlint-enable no-await-in-loop */
    }
  }
});

test('what Jen offers is read from its beginning on every phone, also lying down (AST-22)', async ({
  page,
}, { project }) => {
  test.skip(project.name !== 'computer', 'Every size is tried here');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height, offered] of [
    [320, 568, 3],
    [568, 320, 1],
    [667, 375, 2],
    [844, 390, 3],
    [932, 430, 3],
  ] as const) {
    /* oxlint-disable no-await-in-loop -- one after another */
    await page.setViewportSize({ width, height });
    await page.goto('/es/about');
    const conversation = await openJen(page);
    await expect(conversation.getByText('Hola, soy Jen.')).toBeInViewport({ ratio: 1 });
    for (const question of (await conversation.locator('li button').all()).slice(0, offered))
      await expect(question, `at ${width} × ${height}`).toBeInViewport({ ratio: 0.9 });
    /* oxlint-enable no-await-in-loop */
  }
});

test('a phone that is turned while Jen talks finds her window in its place (AST-22)', async ({
  page,
}, { project }) => {
  test.skip(project.name !== 'computer', 'Every size is tried here');
  await page.setViewportSize({ width: 390, height: 745 });
  await page.goto('/es/about');
  const conversation = await openJen(page);
  const hello = conversation.getByText('Hola, soy Jen.');
  await expect(hello).toBeInViewport({ ratio: 1 });
  for (const [width, height] of [
    [844, 340],
    [390, 745],
    [844, 340],
  ] as const) {
    /* oxlint-disable no-await-in-loop -- one after another */
    await page.setViewportSize({ width, height });
    await expect(hello, `at ${width} × ${height}`).toBeInViewport({ ratio: 1 });
    /* oxlint-enable no-await-in-loop */
  }
  await conversation.getByRole('button', { name: 'Cerrar' }).click();
  await expect(conversation).toBeHidden();
});

/** Where a link is, and each thing in it. */
const places = (link: Element) =>
  [link, ...link.children].map((part) => {
    const { left, right, top, bottom } = part.getBoundingClientRect();
    return [left, right, top + scrollY, bottom + scrollY].map(Math.round);
  });

test('pointing at something in a list moves nothing, and nothing leaves its place (WEB-09)', async ({
  page,
}, { project }) => {
  test.skip(project.name !== 'computer', 'With a finger nobody points');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/es');
  for (const link of await page.locator('ul[data-spots] a').all()) {
    /* oxlint-disable no-await-in-loop -- one after another */
    await link.scrollIntoViewIfNeeded();
    const before = await link.evaluate(places);
    await link.hover();
    await expect(link.locator('.pointed')).toHaveCSS('text-decoration-color', /^rgb\(/);
    expect(await link.evaluate(places)).toEqual(before);
    /* oxlint-enable no-await-in-loop */
  }
});

test('the plan is still there after making the page smaller, reading and going back to its size (DEV-01)', async ({
  page,
}, { project }) => {
  test.skip(project.name !== 'computer', 'It is the zoom of a computer');
  await page.goto('/es');
  const ink = () =>
    page
      .locator('canvas')
      .first()
      .evaluate((canvas: HTMLCanvasElement) => {
        const paper = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data;
        return paper?.some((value, index) => index % 4 === 3 && value > 40) ?? false;
      });
  await expect.poll(ink).toBe(true);
  // The drawing has to be on its way when the size changes: it was then when it got lost, and for good
  for (const [width, down] of [
    [2560, 1500],
    [1280, 700],
    [2560, 2600],
    [1280, 1200],
  ] as const) {
    /* oxlint-disable no-await-in-loop -- one after another */
    await page.evaluate((top) => {
      scrollTo({ top, behavior: 'instant' });
    }, down);
    await page.setViewportSize({ width, height: Math.round(width * 0.56) });
    await expect.poll(ink, `at ${width}`).toBe(true);
    /* oxlint-enable no-await-in-loop */
  }
});
