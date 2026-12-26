/**
 * Takes the pictures of the README and the one shown when somebody shares a link.
 *
 * Usage: start the built website, then `pnpm pictures [address]`
 */
import { chromium, type Page } from '@playwright/test';

const site = process.argv[2] ?? 'http://localhost:3000';
const hero = { width: 1440, height: 810 };

interface Picture {
  readonly file: string;
  readonly path: string;
  readonly theme: 'light' | 'dark';
  readonly size: { readonly width: number; readonly height: number };
  readonly prepare?: (page: Page) => Promise<void>;
}

const pictures: readonly Picture[] = [
  {
    file: 'apps/web/public/share.jpg',
    path: '/en',
    theme: 'dark',
    size: { width: 1200, height: 630 },
    prepare: async (page) => {
      await page.addStyleTag({
        content:
          'body > nav, nav[aria-label], [data-view=overview] > div { visibility: hidden !important }',
      });
      await lightUp(page, 0.7, 0.5);
    },
  },
  {
    file: 'docs/media/home-day.jpg',
    path: '/en',
    theme: 'light',
    size: hero,
    prepare: (page) => lightUp(page, 0.7, 0.45),
  },
  {
    file: 'docs/media/home-night.jpg',
    path: '/en',
    theme: 'dark',
    size: hero,
    prepare: (page) => lightUp(page, 0.78, 0.4),
  },
  {
    file: 'docs/media/world-day.jpg',
    path: '/en/world',
    theme: 'light',
    size: hero,
    prepare: enter,
  },
  {
    file: 'docs/media/world-night.jpg',
    path: '/en/world',
    theme: 'dark',
    size: hero,
    prepare: enter,
  },
];

/** Moves the pointer like a hand would, so the light of the lighthouse follows it. */
async function lightUp(page: Page, x: number, y: number): Promise<void> {
  await page.waitForTimeout(3500);
  const { width, height } = page.viewportSize() ?? hero;
  await page.mouse.move(width * (x - 0.1), height * y);
  await page.mouse.move(width * x, height * y, { steps: 12 });
  await page.waitForTimeout(1500);
}

async function enter(page: Page): Promise<void> {
  await page.waitForSelector('[data-state=complete]', { state: 'attached' });
  await page.waitForTimeout(2500);
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] });
for (const { file, path, theme, size, prepare } of pictures) {
  const page = await browser.newPage({ viewport: size, colorScheme: theme });
  await page.goto(site + path);
  await prepare?.(page);
  await page.screenshot({ path: file, type: 'jpeg', quality: 84 });
  await page.close();
  console.warn(file);
}
await browser.close();
