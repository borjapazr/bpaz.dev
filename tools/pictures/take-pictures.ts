/**
 * Takes the pictures of the README, and the ones that a browser shows to who is going to install the site. The banners are made by `make-banner.ts`, and what a visitor has to
 * earn, like the secrets, comes from the film: `tools/film/publish.ts`.
 *
 * Usage: start the built website, then `pnpm pictures [address] [names…]`. Without names, all of them
 */
import { chromium, type Page } from '@playwright/test';

const [site = 'http://localhost:3000', ...names] = process.argv.slice(2);
const wide = { width: 1440, height: 810 };
const phone = { width: 412, height: 880 };

/** The map follows the hour of Galicia. A picture has to be the same whenever it is taken. */
const noon = 'moment=midday&weather=clear';
const night = 'moment=night&weather=clear';

interface Picture {
  readonly name: string;
  readonly path: string;
  readonly theme: 'light' | 'dark';
  readonly size: typeof wide;
  readonly prepare?: (page: Page) => Promise<void>;
  /** Where it goes, when it is not for the README. */
  readonly folder?: string;
}

/** What `site.webmanifest` shows. */
const app = 'apps/web/public/app';

const pictures: readonly Picture[] = [
  {
    name: 'home',
    path: '/en',
    theme: 'light',
    size: wide,
    // On the campus of Inditex
    prepare: (page) => lightUp(page, 0.6, 0.23),
  },
  { name: 'reading', path: '/en/about', theme: 'light', size: wide, prepare: readAboutPlexus },
  { name: 'world', path: `/en/world?${noon}`, theme: 'light', size: wide, prepare: enter },
  { name: 'square', path: `/en/world/borja?${noon}`, theme: 'light', size: wide, prepare: enter },
  { name: 'night', path: `/en/world/lp45?${night}`, theme: 'dark', size: wide, prepare: enter },
  // The third stop from the end, when the evening falls
  {
    name: 'visit',
    path: '/en/world/furancho?tour=guided',
    theme: 'light',
    size: wide,
    prepare: enter,
  },
  {
    name: 'parchment',
    path: '/en/world?open=parchment',
    theme: 'light',
    size: wide,
    prepare: enter,
  },
  { name: 'phone-home', path: '/en', theme: 'light', size: phone, prepare: settle },
  { name: 'phone-jen', path: '/en/about', theme: 'light', size: phone, prepare: talk },
  {
    name: 'phone-world',
    path: '/en/world?festival=christmas',
    theme: 'dark',
    size: phone,
    prepare: enter,
  },
  {
    name: 'app-home',
    path: '/en',
    theme: 'light',
    size: wide,
    prepare: (page) => lightUp(page, 0.6, 0.23),
    folder: app,
  },
  {
    name: 'app-world',
    path: `/en/world?${noon}`,
    theme: 'light',
    size: wide,
    prepare: enter,
    folder: app,
  },
  {
    name: 'app-phone-home',
    path: '/en',
    theme: 'light',
    size: phone,
    prepare: settle,
    folder: app,
  },
  {
    name: 'app-phone-world',
    path: `/en/world?${noon}`,
    theme: 'light',
    size: phone,
    prepare: enter,
    folder: app,
  },
];

/** Moves the pointer like a hand would, so the light of the lighthouse follows it. */
async function lightUp(page: Page, x: number, y: number): Promise<void> {
  await page.waitForTimeout(3500);
  const { width, height } = page.viewportSize() ?? wide;
  await page.mouse.move(width * (x - 0.1), height * y);
  await page.mouse.move(width * x, height * y, { steps: 12 });
  await page.waitForTimeout(1500);
}

/** When everything has landed, LP45 is built and Borja has his hand up. */
async function enter(page: Page): Promise<void> {
  await page.waitForSelector('[data-state=complete]', { state: 'attached' });
  await page.waitForTimeout(2300);
  if (page.url().includes('lp45')) await page.waitForTimeout(5000);
}

/** Scrolls until it is the turn of that stage, and lets the light get there. */
async function readAboutPlexus(page: Page): Promise<void> {
  await page.waitForTimeout(3000);
  const lit = page.locator('[data-lit][data-spot="plexus"]');
  for (let turn = 0; turn < 60 && (await lit.count()) === 0; turn++) {
    // One turn of the wheel after another, as a hand does
    // eslint-disable-next-line no-await-in-loop
    await page.mouse.wheel(0, 30);
    // eslint-disable-next-line no-await-in-loop
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(2500);
}

async function settle(page: Page): Promise<void> {
  await page.waitForTimeout(4000);
}

async function talk(page: Page): Promise<void> {
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Jen, the magpie' }).click();
  await page.getByRole('button', { name: 'What did he study?' }).click();
  // Until she has said it all, with where it comes from
  await page.getByRole('list', { name: 'Where it comes from' }).waitFor({ timeout: 40_000 });
  await page.waitForTimeout(2500);
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] });
const wanted = pictures.filter(({ name }) => names.length === 0 || names.includes(name));
for (const { name, path, theme, size, prepare, folder = 'docs/media' } of wanted) {
  const onPhone = size === phone;
  const page = await browser.newPage({
    viewport: size,
    colorScheme: theme,
    isMobile: onPhone,
    hasTouch: onPhone,
    deviceScaleFactor: onPhone ? 2 : 1,
  });
  // The entrance is for a film, not for a picture
  await page.addInitScript(() => {
    localStorage.setItem('entrance', 'seen');
    localStorage.setItem('visit', '["offered"]');
    localStorage.setItem('secrets', '["letters","copita","octopus"]');
  });
  await page.goto(site + path);
  await prepare?.(page);
  const file = `${folder}/${name}.jpg`;
  await page.screenshot({ path: file, type: 'jpeg', quality: 84 });
  await page.close();
  console.warn(file);
}
await browser.close();
