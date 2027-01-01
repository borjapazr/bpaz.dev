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

test('with no room for the drawing, each stage brings its picture, and the finger gives it its colours (WEB-08)', async ({
  page,
}, { project }) => {
  test.skip(
    !['phone', 'iphone', 'tablet'].includes(project.name),
    'Only there the paper takes the whole screen',
  );
  await page.goto('/es/about');
  const postcard = page.locator('li[data-spot="plexus"] > [aria-hidden]');
  const colours = postcard.locator('img').last();
  /** Puts the top of the picture there: 0 is the top of the screen, and 1 the bottom. */
  const putAt = (share: number) =>
    postcard.evaluate((card, place) => {
      scrollBy({
        top: card.getBoundingClientRect().top - innerHeight * place,
        behavior: 'instant',
      });
    }, share);
  const howMuch = () => colours.evaluate((image) => Number(getComputedStyle(image).opacity));

  await putAt(0.75);
  await expect
    .poll(() => colours.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBe(1000);
  await expect.poll(howMuch).toBe(0);
  await putAt(0.5);
  await expect.poll(howMuch).toBeGreaterThan(0.1);
  expect(await howMuch()).toBeLessThan(0.9);
  await putAt(0.3);
  await expect.poll(howMuch).toBe(1);
  // It was turned off while it was still whole in front of them
  await putAt(-0.05);
  await expect.poll(howMuch).toBe(1);

  // Who asks for less movement has it in colour from the beginning
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await putAt(0.75);
  await expect.poll(howMuch).toBe(1);
});

test('the feed, the profile and the articles are there for machines too (WEB-15)', async ({
  page,
  request,
}) => {
  await page.goto('/gl');
  const feed = await page.locator('link[type="application/rss+xml"]').getAttribute('href');
  // Who asks in a language that there is not is told so, and it is not a fault of the site
  expect((await request.get('/xx/feed.xml')).status()).toBe(404);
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
  await conversation.getByRole('link', { name: /^No guardo nada/ }).click();
  await expect(page).toHaveURL(/\/es\/privacy$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacidad');
  expect(await context.cookies()).toEqual([]);
});

test('every source is said next to its number, and whole (WEB-10)', async ({ page, isMobile }) => {
  await page.goto('/es/writing/abliterated-models');
  const numbers = page.locator('a[data-footnote-ref]');
  const card = page.getByRole('tooltip');
  const { width, height } = page.viewportSize() ?? { width: 1280, height: 720 };
  const total = await numbers.count();
  expect(total).toBeGreaterThan(15);
  for (let index = 0; index < total; index++) {
    const number = numbers.nth(index);
    /* oxlint-disable no-await-in-loop -- one after another, as they are read */
    await number.evaluate((element) => {
      element.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    await (isMobile ? number.tap() : number.hover());
    await expect(number).toHaveAttribute('data-open');
    await expect(card).toBeVisible();
    const [about, said] = await Promise.all([number.boundingBox(), card.boundingBox()]);
    if (!about || !said) throw new Error('Nothing is seen');
    const middle = about.x + about.width / 2;
    expect(said.x).toBeGreaterThanOrEqual(0);
    expect(said.x + said.width).toBeLessThanOrEqual(width);
    expect(said.y).toBeGreaterThanOrEqual(0);
    expect(said.y + said.height).toBeLessThanOrEqual(height);
    // Next to it, and not over it
    expect(middle).toBeGreaterThan(said.x);
    expect(middle).toBeLessThan(said.x + said.width);
    const apart =
      said.y > about.y ? said.y - (about.y + about.height) : about.y - said.y - said.height;
    expect(apart).toBeGreaterThan(0);
    expect(apart).toBeLessThan(20);
    /* oxlint-enable no-await-in-loop */
  }
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
});

test('a finger opens the source that the mouse of Safari had opened before (WEB-10)', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'It is a mouse that nobody has');
  await page.goto('/es/writing/abliterated-models');
  const [first, second] = [0, 1].map((index) => page.locator('a[data-footnote-ref]').nth(index));
  if (!first || !second) throw new Error('There are no sources');
  await first.scrollIntoViewIfNeeded();
  await first.tap();
  await expect(first).toHaveAttribute('data-open');
  // It stays where the last touch was, and when the page moves it is over what gets there
  await second.scrollIntoViewIfNeeded();
  await second.hover();
  await expect(second).toHaveAttribute('data-open');
  await second.tap();
  await page.waitForTimeout(400);
  await expect(second).toHaveAttribute('data-open');
  // And the same finger closes what it has opened
  await second.tap();
  await expect(second).not.toHaveAttribute('data-open');
});

test('all the titles are underlined in the same way, as long as their last line (WEB-23)', async ({
  page,
}) => {
  for (const address of [
    '/es/about',
    '/es/making',
    '/es/connect',
    '/es/writing/abliterated-models',
  ]) {
    // eslint-disable-next-line no-await-in-loop
    await page.goto(address);
    // eslint-disable-next-line no-await-in-loop
    const titles = await page.locator('[data-sheet] h2:not(#footnote-label)').evaluateAll((all) =>
      all.map((title) => {
        const words = title.firstElementChild ?? title;
        const pen = getComputedStyle(words, '::after');
        // Chromium ends with a line of nothing, which is where the pen hangs from
        const last = [...words.getClientRects()].findLast(({ width }) => width > 0);
        return {
          says: title.textContent,
          isLonger: Number.parseFloat(pen.width) - (last?.width ?? 0),
          line: [pen.height, pen.backgroundImage, getComputedStyle(title).fontFamily].join(' · '),
        };
      }),
    );
    expect(titles.length).toBeGreaterThan(3);
    expect(titles.filter(({ isLonger }) => !(Math.abs(isLonger) < 1))).toEqual([]);
    expect(new Set(titles.map(({ line }) => line)).size).toBe(1);
    expect(titles[0]?.line).toMatch(/^12px · url/);
  }
});

/** What grows with the screen has decimals, and a browser draws them where it can. */
const same = (one: number, other: number): boolean => Math.abs(one - other) < 1.1;

test('a page begins where the name does and ends where the languages do, with its text in the middle (WEB-23)', async ({
  page,
}, { project }) => {
  test.skip(
    project.name !== 'computer',
    'It is the same everywhere, and here there are all the widths',
  );
  /** Where it begins and ends, without the paper that it brings at each side. */
  const edges = async (what: string) =>
    page
      .locator(what)
      .first()
      .evaluate((element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        const air = element.matches('[data-brand]')
          ? parseFloat(getComputedStyle(element).paddingInlineStart)
          : 0;
        return { left: left + air, right: right - air, top, bottom };
      });
  for (const width of [1100, 1280, 1470, 1728, 1920, 2560, 3440]) {
    /* oxlint-disable no-await-in-loop -- one after another */
    await page.setViewportSize({ width, height: Math.max(800, Math.round(width * 0.5)) });
    for (const address of ['/es/writing/how-this-site-was-made', '/es/about', '/es/privacy']) {
      await page.goto(address);
      const [name, languages, sheet, text, list] = await Promise.all([
        edges('a[data-brand]'),
        edges('[data-settings]'),
        edges('[data-sheet]'),
        edges('[data-sheet] > :nth-child(2)'),
        edges('nav[data-parts]'),
      ]);
      // One distance between boxes, on any screen: over the languages, under them, and from the sheet to its list
      const gutter = languages.top;
      const rules = {
        'the sheet begins where the name does': same(sheet.left, name.left),
        'the list ends where the languages do': same(list.right, languages.right),
        'the list begins as high as the sheet': same(list.top, sheet.top),
        'there is as much under the languages as over them': same(
          sheet.top - languages.bottom,
          gutter,
        ),
        'and between the sheet and its list': same(list.left - sheet.right, gutter),
        'the text is in the middle of the sheet': same(
          text.left - sheet.left,
          sheet.right - text.right,
        ),
        'the page is in the middle of the screen': same(sheet.left, width - list.right),
        'and does not leave a big screen empty': list.right - sheet.left > width * 0.55,
      };
      const broken = Object.entries(rules).flatMap(([rule, isKept]) => (isKept ? [] : [rule]));
      expect(broken, `${address} at ${width}`).toEqual([]);
    }
    /* oxlint-enable no-await-in-loop */
  }
});

test('in the list of articles the drawing waits for somebody to point at one, and does not choose for them (WEB-09)', async ({
  page,
}) => {
  await page.goto('/es/writing');
  // What each value does is in blueprint/page.ts: with `read` it went to a buoy that nobody had asked for
  await expect(page.locator('ul[data-spots="point"] > li[data-spot^="buoy-"]')).not.toHaveCount(0);
  await expect(page.locator('[data-spots="read"]')).toHaveCount(0);
  await page.goto('/es/about');
  await expect(page.locator('[data-spots="read"]')).toHaveCount(1);
});
