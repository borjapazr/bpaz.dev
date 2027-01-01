import { expect, test } from '@playwright/test';

import { openJen } from './ask-jen.ts';
import { comesBack } from './known-visitor.ts';
import { giveItANotch, installed, lyingDown } from './notch.ts';
import { onTopOfEachOther } from './on-top-of-each-other.ts';
import { outOfPlace } from './out-of-place.ts';
import { withoutCard } from './without-card.ts';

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

test('over the map nothing is on top of anything else, at any width (DEV-01)', async ({ page }, {
  project,
}) => {
  test.skip(project.name !== 'computer', 'Every size is tried here');
  await page.addInitScript(withoutCard);
  await page.goto('/es/world/frades');
  // As if they had gone somewhere: the button to come back is at the edge of the compass
  await page.addStyleTag({
    content: '* { transition: none !important } [data-away] { scale: 1 !important }',
  });
  // Not only the ones of phones that we know: it went wrong at 430, between two that were tried
  const widths = Array.from({ length: 98 }, (_, index) => 320 + index * 8);
  for (const height of [880, 568, 390, 330]) {
    for (const width of widths) {
      /* oxlint-disable no-await-in-loop -- one after another */
      await page.setViewportSize({ width, height });
      expect(await page.evaluate(onTopOfEachOther), `at ${width} × ${height}`).toEqual([]);
      /* oxlint-enable no-await-in-loop */
    }
  }
});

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
    [667, 330],
    [725, 331],
    [844, 340],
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
  for (const [width, height] of [
    [320, 568],
    [375, 553],
    [375, 667],
    [393, 740],
    [412, 700],
    [568, 320],
    // With the bars of the browser
    [667, 330],
    [852, 331],
    [932, 430],
  ] as const) {
    /* oxlint-disable no-await-in-loop -- one after another */
    await page.setViewportSize({ width, height });
    await page.goto('/es/about');
    const conversation = await openJen(page);
    await expect(conversation.getByText('Hola, soy Jen')).toBeInViewport({ ratio: 1 });
    await expect(conversation.locator('li button')).toHaveCount(4);
    for (const question of await conversation.locator('li button').all())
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
  const hello = conversation.getByText('Hola, soy Jen');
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

test('the drawings of the bar are together on every phone, standing up and lying down (WEB-20)', async ({
  page,
}, { project }) => {
  test.skip(project.name !== 'computer', 'Every size is tried here');
  await page.goto('/es/about');
  for (const [width, height] of [
    [320, 568],
    [393, 740],
    [700, 800],
    [725, 331],
    [932, 430],
  ] as const) {
    /* oxlint-disable no-await-in-loop -- one after another */
    await page.setViewportSize({ width, height });
    const bar = await page.locator('[data-jen]').boundingBox();
    expect(bar?.width, `at ${width} × ${height}`).toBeLessThanOrEqual(440);
    // And in the middle
    expect(Math.abs((bar?.x ?? 0) * 2 + (bar?.width ?? 0) - width)).toBeLessThanOrEqual(1);
    /* oxlint-enable no-await-in-loop */
  }
});

test('in the bar of a phone all the drawings stand on the same line (WEB-20)', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) > 760, 'With more room they are words');
  await page.addInitScript(withoutCard);
  await page.goto('/es/world');
  const feet = await page
    .locator('[data-jen] nav a svg[viewBox="0 0 24 24"]:visible')
    .evaluateAll((drawings) =>
      drawings.map((drawing) => drawing.getBoundingClientRect().bottom.toFixed(1)),
    );
  expect(feet).toHaveLength(4);
  expect(new Set(feet).size).toBe(1);
});

test('a finger leaves nothing tilted in the bar (WEB-20)', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'With a mouse it is what says that it can be pressed');
  await page.addInitScript(withoutCard);
  await page.goto('/es/world');
  // What a phone does with the last thing that was touched, and a tablet too
  const way = page.getByRole('link', { name: /Volver a la web|La web/ });
  await way.hover();
  await page.waitForTimeout(400);
  await expect(way).toHaveCSS('transform', 'none');
});

test.describe('a phone with a notch, lying down (DEV-06)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chromium can pretend it');
  const canvas = 'main canvas';

  test('nothing to press is under it, and the map is', async ({ page }) => {
    test.slow();
    const { size, notch } = lyingDown.safari;
    const [width, height] = size;
    await page.setViewportSize({ width, height });
    await giveItANotch(page, notch);
    await comesBack(page);
    // What comes in with the map is already in its place
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/es/world');
    await expect(page.locator('[data-state="complete"]')).toBeAttached({ timeout: 90_000 });
    expect((await page.locator(canvas).boundingBox())?.x).toBe(0);
    for (const part of await page.locator('header, [data-jen], aside').all()) {
      // oxlint-disable-next-line no-await-in-loop -- one after another
      const box = await part.boundingBox();
      if (!box) continue;
      expect(box.x).toBeGreaterThanOrEqual(notch.left - 9);
      expect(box.x + box.width).toBeLessThanOrEqual(width - notch.right + 9);
    }
  });

  test('where a browser puts the page beside it, the map goes to look for the edge', async ({
    browser,
  }) => {
    const { size, notch, agent, screen } = lyingDown.chrome;
    const [width, height] = size;
    const viewport = { width, height };
    const context = await browser.newContext({ viewport, screen, userAgent: agent });
    const page = await context.newPage();
    await giveItANotch(page, notch);
    await comesBack(page);
    await page.goto('/es/world');
    await expect(page.locator('html')).toHaveAttribute('data-beside-the-notch');
    const map = await page.locator(canvas).boundingBox();
    expect(map).toMatchObject({ x: -notch.left, width: width + notch.left });
    // It is of the page, and it is the page that is moved: what is fixed is cut at that edge on a phone
    expect(await page.evaluate(() => scrollX)).toBe(notch.left);
    await expect(page.locator('main div:has(> canvas)')).toHaveCSS('position', 'absolute');
    // And what is pressed goes on keeping out of it
    expect((await page.locator('header').first().boundingBox())?.x).toBeGreaterThanOrEqual(
      notch.left - 9,
    );
    // On a page of words there is no map, and everything is already beside it: nothing is moved away twice
    await page.goto('/es/about');
    expect((await page.locator('header').first().boundingBox())?.x).toBe(0);
    await expect(page.locator('html')).toHaveCSS('--notch-start', '0px');
    await context.close();
  });
});

test('installed on a phone, nothing to press is under its camera (WEB-28)', async ({ page }, {
  project,
}) => {
  test.skip(project.name !== 'phone', 'Only Chromium can pretend it');
  const { size, notch } = installed;
  const [width, height] = size;
  await page.setViewportSize({ width, height });
  await giveItANotch(page, notch);
  await page.addInitScript(withoutCard);
  for (const address of ['/es', '/es/about', '/es/world/frades']) {
    /* oxlint-disable no-await-in-loop -- one after another */
    await page.goto(address);
    await page.addStyleTag({ content: '* { transition: none !important }' });
    const highest = await page.evaluate(() =>
      Math.min(
        ...[...document.querySelectorAll('header :is(a, button), main :is(a, button)')]
          .map((one) => one.getBoundingClientRect())
          .filter(({ width: wide, bottom }) => wide > 0 && bottom > 0)
          .map(({ top }) => top),
      ),
    );
    expect(highest, address).toBeGreaterThanOrEqual(notch.top - 8);
    expect(await page.evaluate(onTopOfEachOther), address).toEqual([]);
    /* oxlint-enable no-await-in-loop */
  }
});

test('at both ends of a phone there is never a veil that is fixed, and outside of the sheet closes it (AST-22)', async ({
  page,
}, { project }) => {
  test.skip(!['phone', 'iphone'].includes(project.name), 'It is a sheet on a phone');
  await page.goto('/es/about');
  // As Safari looks: at the middle of each end, while it comes up too. A veil answers with the name of its window
  const ends = await page.evaluate(async () => {
    const seen = new Set<string>();
    const bird = document.querySelector<HTMLElement>('[data-jen] button[aria-expanded]');
    bird?.click();
    let began = performance.now();
    while (performance.now() - began < 900) {
      // Pressed before the page answers, she comes when it does
      if (bird?.getAttribute('aria-expanded') === 'false') began = performance.now();
      for (const y of [4, innerHeight - 4])
        seen.add(document.elementFromPoint(innerWidth / 2, y)?.tagName ?? 'nothing');
      // oxlint-disable-next-line no-await-in-loop -- one after another
      await new Promise(requestAnimationFrame);
    }
    return [...seen];
  });
  expect(ends).not.toContain('DIALOG');
  const conversation = page.getByRole('dialog', { name: 'Jen, la urraca' });
  await expect(conversation).toBeVisible();
  // Nor through the sheet, from its line to its foot, and with the keyboard out
  const holes = await conversation.evaluate((sheet: HTMLElement) =>
    [0, 300].flatMap((covered) => {
      sheet.style.setProperty('--covered', `${covered}px`);
      const { top } = sheet.getBoundingClientRect();
      const found = [];
      for (let y = Math.ceil(top) + 3; y < innerHeight; y++)
        if (document.elementFromPoint(innerWidth / 2, y) === sheet) found.push(y);
      sheet.style.setProperty('--covered', '0px');
      return found;
    }),
  );
  expect(holes).toEqual([]);
  await page.touchscreen.tap(60, 40);
  await expect(conversation).toBeHidden();
});

test('under the bars of glass of a phone there is more map, and what is framed is the same (DEV-07)', async ({
  browser,
}, { project }) => {
  test.skip(project.name !== 'computer', 'No browser here has bars of glass: it is pretended');
  test.slow();
  const viewport = { width: 393, height: 695 };
  const agent =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1';
  const context = await browser.newContext({ viewport, userAgent: agent, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await comesBack(page);
  await page.addInitScript(() => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (what: string, value?: string) =>
      what === '-webkit-touch-callout' ||
      (value === undefined ? supports(what) : supports(what, value));
  });
  await page.goto('/es/world/inditex');
  // What the style sheet does only on an iPhone
  await page.addStyleTag({
    content: '[data-view="stage"] { --whole-from: 140px; min-height: calc(280px + 100lvh) }',
  });
  await expect(page.locator('html')).toHaveAttribute('data-map-in-page');
  await page.evaluate(() => {
    dispatchEvent(new Event('resize'));
  });
  const box = await page.locator('main canvas').boundingBox();
  expect(box?.y).toBeLessThanOrEqual(-62);
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeGreaterThanOrEqual(viewport.height + 58);
  expect(await page.evaluate(() => scrollY)).toBe(140);
  await context.close();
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
