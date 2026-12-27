/**
 * Takes the pictures of the README. The banners are made by `make-banner.ts`.
 *
 * Usage: start the built website, then `pnpm pictures [address]`
 */
import { chromium, type Page } from '@playwright/test';

const site = process.argv[2] ?? 'http://localhost:3000';
const wide = { width: 1440, height: 810 };
const phone = { width: 412, height: 880 };

interface Picture {
  readonly name: string;
  readonly path: string;
  readonly theme: 'light' | 'dark';
  readonly size: typeof wide;
  readonly prepare?: (page: Page) => Promise<void>;
}

const pictures: readonly Picture[] = [
  {
    name: 'home',
    path: '/en',
    theme: 'light',
    size: wide,
    prepare: (page) => lightUp(page, 0.7, 0.45),
  },
  { name: 'world', path: '/en/world', theme: 'light', size: wide, prepare: enter },
  { name: 'night', path: '/en/world/lp45', theme: 'dark', size: wide, prepare: enter },
  { name: 'square', path: '/en/world/borja', theme: 'light', size: wide, prepare: enter },
  { name: 'phone-home', path: '/en', theme: 'light', size: phone, prepare: settle },
  { name: 'phone-jen', path: '/en/about', theme: 'light', size: phone, prepare: talk },
  { name: 'phone-world', path: '/en/world/vigo', theme: 'dark', size: phone, prepare: enter },
];

/** Moves the pointer like a hand would, so the light of the lighthouse follows it. */
async function lightUp(page: Page, x: number, y: number): Promise<void> {
  await page.waitForTimeout(3500);
  const { width, height } = page.viewportSize() ?? wide;
  await page.mouse.move(width * (x - 0.1), height * y);
  await page.mouse.move(width * x, height * y, { steps: 12 });
  await page.waitForTimeout(1500);
}

async function enter(page: Page): Promise<void> {
  await page.waitForSelector('[data-state=complete]', { state: 'attached' });
  await page.waitForTimeout(2500);
}

async function settle(page: Page): Promise<void> {
  await page.waitForTimeout(4000);
}

async function talk(page: Page): Promise<void> {
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Jen, the magpie' }).click();
  await page.getByRole('button', { name: 'What did he do at Plexus?' }).click();
  await page.waitForTimeout(1500);
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] });
for (const { name, path, theme, size, prepare } of pictures) {
  const onPhone = size === phone;
  const page = await browser.newPage({
    viewport: size,
    colorScheme: theme,
    isMobile: onPhone,
    hasTouch: onPhone,
    deviceScaleFactor: onPhone ? 2 : 1,
  });
  await page.goto(site + path);
  await prepare?.(page);
  const file = `docs/media/${name}.jpg`;
  await page.screenshot({ path: file, type: 'jpeg', quality: 84 });
  await page.close();
  console.warn(file);
}
await browser.close();
