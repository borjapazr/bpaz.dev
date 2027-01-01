import { AxeBuilder } from '@axe-core/playwright';
import { surfaceWith } from '@bpaz/contracts';
import { expect, type Locator, type Page, test } from '@playwright/test';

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
  '/es/connect',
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

test('the text of a place is there from the first moment, and fades from one to another (PRF-10)', async ({
  page,
}) => {
  await page.goto('/es/world/plexus');
  const text = page.locator('[data-part="text"]');
  await expect(text).toContainText('Plexus Tech, de 2016 a 2026');
  // What begins transparent is not painted for the browser, and on a slow phone it took half a minute
  await expect(text).toHaveCSS('animation-name', 'none');
  await page.getByRole('link', { name: 'Santiago', exact: true }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Santiago');
  await expect(text).not.toHaveCSS('animation-name', 'none');
});

test('on paper there is only what is read, on white (WEB-27)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/es/about');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  await expect(page.getByRole('heading', { name: 'Hola, soy Borja' })).toBeVisible();
  await expect(
    page.locator('[data-jen], [data-settings], canvas').filter({ visible: true }),
  ).toHaveCount(0);
  const paper = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--paper-raised').trim(),
  );
  expect(paper).toMatch(/^#f/);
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

test('search engines find the map of the site, and no page leads nowhere', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  const address = /^Sitemap: https:\/\/bpaz\.dev(.+)$/m.exec(robots)?.[1] ?? '';
  const answer = await request.get(address);
  expect(answer.headers()['content-type']).toContain('xml');
  const addresses = [...(await answer.text()).matchAll(/<loc>https:\/\/bpaz\.dev([^<]+)<\/loc>/g)];
  expect(addresses.length).toBeGreaterThan(100);
  const written = new Set(addresses.map(([, path = '']) => path));
  const wrong: string[] = [];
  await Promise.all(
    [...written].map(async (path) => {
      const page = await request.get(path);
      const html = await page.text();
      if (page.status() !== 200) wrong.push(`${path}: ${String(page.status())}`);
      // One address for each page, and it is the one that the map says
      if (!html.includes(`<link rel="canonical" href="https://bpaz.dev${path}"`)) {
        wrong.push(`${path} says that it is another one`);
      }
      for (const [, link = ''] of html.matchAll(/<a [^>]*href="(\/(?:es|gl|en)\b[^"#?]*)/g)) {
        if (!written.has(link) && !link.endsWith('.xml')) wrong.push(`${path} leads to ${link}`);
      }
    }),
  );
  expect(wrong).toEqual([]);
});

for (const path of ['/es/world/atlantis', '/es/writing/atlantis', '/es/atlantis', '/atlantis'])
  test(`${path} does not exist, and says so (WEB-14)`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Esto no está en mi mundo' })).toBeVisible();
    await expect(page).toHaveTitle('Esto no está en mi mundo · Borja Paz');
    // Once: two of them that say the opposite are read as the worst of both
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });

async function sizeOf(what: Locator) {
  const { width, height } = (await what.boundingBox()) ?? { width: 0, height: 0 };
  return [Math.round(width), Math.round(height)];
}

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
  const before = await sizeOf(way);

  await way.click();
  const film = page.getByLabel('El tráiler');
  await expect(film).toBeFocused();
  // The picture had the shape of its film already: nothing changes its place
  expect(await sizeOf(film)).toEqual(before);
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

test('the end of a page says which version it is, and nothing moves when it comes (OPS-07)', async ({
  page,
}) => {
  const { promise: isTime, resolve: letItCome } = Promise.withResolvers<void>();
  await page.route('**/version.json', async (route) => {
    await isTime;
    await route.continue();
  });
  await page.goto('/es/about');
  const footer = page.locator('main footer');
  await footer.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  const version = footer.getByRole('link', { name: /^v\d+\.\d+\.\d+ qué trae/ });
  await expect(version).toHaveCount(0);
  const before = await sizeOf(footer);

  letItCome();
  await expect(version).toBeVisible();
  await expect(version).toHaveAttribute('href', /\/releases\/tag\/v\d+\.\d+\.\d+$/);
  expect(await sizeOf(footer)).toEqual(before);
});

interface Picture {
  readonly src: string;
  readonly sizes: string;
}
interface Shortcut {
  readonly url: string;
  readonly icons: readonly Picture[];
}

test('the icon of the site leads straight to Jen, and once (WEB-28)', async ({ page }) => {
  await page.goto('/es#jen');
  const jen = page.getByRole('dialog', { name: 'Jen, la urraca' });
  await expect(jen).toBeVisible();
  await expect(page).toHaveURL(/\/es$/);
  // Who comes back to the page does not find her again
  await page.reload();
  await expect(page.getByRole('button', { name: 'Jen, la urraca' })).toBeVisible();
  await expect(jen).toBeHidden();
});

test('an article is shared with the address that is for everybody (WEB-29)', async ({ page }) => {
  const said: string[] = [];
  page.on('console', (message) => {
    const [, what] = /^shared: (.+)$/.exec(message.text()) ?? [];
    if (what) said.push(what);
  });
  // What each browser has for this opens a window of the system, where no journey gets
  await page.addInitScript(() => {
    // It is how what happens there gets here
    // oxlint-disable-next-line unicorn/consistent-function-scoping, eslint/no-console
    const tell = async (what: string) => console.info(`shared: ${what}`);
    Object.defineProperty(navigator, 'share', {
      value: ({ title, url }: ShareData) => tell(`${title} ${url}`),
    });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: tell } });
  });
  await page.goto('/es/writing/abliterated-models?from=somewhere');
  const share = page.getByRole('button', { name: 'Compartir este artículo' });
  await share.scrollIntoViewIfNeeded();
  const before = await sizeOf(share);
  await share.click();
  const isInHand = await page.evaluate(
    () => matchMedia('(width <= 760px), (height <= 520px), (pointer: coarse)').matches,
  );
  const address = 'https://bpaz.dev/es/writing/abliterated-models';
  await expect.poll(() => said.length).toBe(1);
  if (isInHand) {
    expect(said[0]).toMatch(new RegExp(`^.+ ${address}$`));
    return;
  }
  expect(said).toEqual([address]);
  await expect(page.getByRole('status').filter({ hasText: 'Enlace copiado' })).toBeAttached();
  // The mouse is on the button, and nothing that is pressed changes its size
  const done = page.locator('button[data-copied="true"]');
  expect(await sizeOf(done)).toEqual(before);
  await expect(share).toBeVisible();
});

test('the site can be installed, with everything that it says to have (WEB-28)', async ({ page }, {
  project,
}) => {
  await page.goto('/gl');
  const address = await page.locator('link[rel="manifest"]').getAttribute('href');
  const answer = await page.request.get(address ?? '');
  // A browser that kept the one of before said that it could not be installed
  expect(answer.headers()['cache-control']).toBe('no-cache');
  const manifest = await answer.json();
  expect(manifest).toMatchObject({ id: '/', start_url: '/gl', display: 'standalone' });
  const shortcuts: Shortcut[] = manifest.shortcuts;
  const pictures: Picture[] = [
    ...manifest.icons,
    ...manifest.screenshots,
    ...shortcuts.flatMap(({ icons }) => icons),
  ];
  const real = await page.evaluate(
    (sources) =>
      Promise.all(
        sources.map(async (source) => {
          const { width, height } = await createImageBitmap(await (await fetch(source)).blob());
          return `${width}x${height}`;
        }),
      ),
    pictures.map(({ src }) => src),
  );
  expect(real).toEqual(pictures.map(({ sizes }) => sizes));

  // Only Chrome says what is missing
  if (project.name !== 'computer') return;
  const chrome = await page.context().newCDPSession(page);
  const { installabilityErrors } = await chrome.send('Page.getInstallabilityErrors');
  // Each journey is in a window of its own that keeps nothing, and from there nothing is installed
  expect(installabilityErrors.filter(({ errorId }) => errorId !== 'in-incognito')).toEqual([]);
});

test('nothing on the site goes against its own security policy (SEC-07)', async ({ page }) => {
  await page.addInitScript(() => {
    addEventListener('securitypolicyviolation', ({ violatedDirective, blockedURI }) => {
      sessionStorage.setItem('broken', `${violatedDirective}: ${blockedURI}`);
    });
  });
  for (const address of ['/es', '/es/writing/abliterated-models', '/es/connect', '/es/world']) {
    /* oxlint-disable no-await-in-loop -- one after another */
    await page.goto(address);
    await page.waitForLoadState('load');
    expect(await page.evaluate(() => sessionStorage.getItem('broken')), address).toBeNull();
    /* oxlint-enable no-await-in-loop */
  }
});
