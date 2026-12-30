/**
 * Opens everything that can be open over the map, in each language, by day and by night and on every kind of screen, and
 * says what an eye would not forgive. What it looks for is in `faults.ts`.
 *
 * Usage: `pnpm preview:phone` in another terminal, and `node tools/measure/map.ts [http://localhost:3100]`
 */
import { chromium, type Page } from '@playwright/test';

import { giveItANotch, lyingDown, type Notch } from '../../apps/web/e2e/notch.ts';
import { outOfPlace } from '../../apps/web/e2e/out-of-place.ts';
import { siteTexts } from '../../packages/content/src/index.ts';
import { type Locale, locales } from '../../packages/contracts/src/index.ts';
import { faultsOfThePage } from './faults.ts';

const [site = 'http://localhost:3100'] = process.argv.slice(2);
interface Screen {
  readonly size: readonly [width: number, height: number];
  readonly isTouched: boolean;
  readonly notch?: Notch;
  /** What it says that it is, and how big its glass is, if it matters. */
  readonly agent?: string;
  readonly screen?: { readonly width: number; readonly height: number };
}
const screens: readonly Screen[] = [
  { size: [320, 568], isTouched: true },
  { size: [390, 745], isTouched: true },
  // Lying down, and with the bars of its browser
  { size: [844, 340], isTouched: true },
  { size: [667, 330], isTouched: true },
  { ...lyingDown.safari, isTouched: true },
  { ...lyingDown.chrome, isTouched: true },
  { size: [820, 1180], isTouched: true },
  { size: [1280, 720], isTouched: false },
  { size: [2560, 1440], isTouched: false },
];

/** Each fault, and where it has been seen. */
const seen = new Map<string, string[]>();
const say = (fault: string, where: string) => {
  seen.set(fault, [...(seen.get(fault) ?? []), where]);
};

/** Whoever has it has never been on the map: they are offered a visit. */
const isNew = 'new';
const isComplete = async (page: Page) => {
  await page.locator('[data-state="complete"]').waitFor({ state: 'attached', timeout: 60_000 });
};

/** What can be open, and how one gets there. Each one begins from where the last one was. */
function statesOf(page: Page, locale: Locale): readonly (readonly [string, () => Promise<void>])[] {
  const { world, jen } = siteTexts[locale];
  const press = async (name: string | RegExp) => {
    const button = page.getByRole('button', { name }).first();
    if (await button.isVisible()) await button.click();
  };
  const goTo = async (address: string) => {
    await page.evaluate((to) => {
      history.pushState({}, '', to);
    }, `/${locale}/world${address}`);
    await page.waitForTimeout(700);
  };
  const unfold = () => press(world.controls.unfold);
  const open = async (title: string) => {
    await unfold();
    await page.locator('summary', { hasText: title }).first().click();
  };
  return [
    ['as it comes', async () => {}],
    ['its card', unfold],
    ['the credential', () => open(world.credential.title)],
    ['the buoys', () => open(world.buoys.title)],
    ['the places', () => open(world.places)],
    [
      'the sky',
      async () => {
        await press(new RegExp(world.sky.label('.*', '').trim().slice(0, 6)));
      },
    ],
    [
      'a place',
      async () => {
        await page.keyboard.press('Escape');
        await goTo('/santiago');
        await unfold();
      },
    ],
    ['the guided visit', () => goTo('/frades?tour=guided')],
    ['a secret', () => goTo('?secret=octopus')],
    ['a festival', () => goTo('?festival=samain')],
    ['the parchment', () => goTo('?open=parchment')],
    [
      'Jen',
      async () => {
        await page.keyboard.press('Escape');
        await goTo('');
        await press(new RegExp(jen.name));
      },
    ],
    [
      'the first time',
      async () => {
        await page.evaluate((key) => {
          sessionStorage.setItem(key, 'yes');
          localStorage.removeItem('visit');
        }, isNew);
        await page.goto(`${site}/${locale}/world`);
        await isComplete(page);
      },
    ],
  ];
}

const jobs = screens.flatMap((screen) =>
  locales.flatMap((locale) =>
    (['light', 'dark'] as const).map((theme) => ({ screen, locale, theme })),
  ),
);
const [many, began] = [jobs.length, performance.now()];
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'],
});

async function look({ screen, locale, theme }: (typeof jobs)[number]): Promise<void> {
  const [width, height] = screen.size;
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: screen.isTouched,
    hasTouch: screen.isTouched,
    colorScheme: theme,
    reducedMotion: 'reduce',
    ...(screen.agent ? { userAgent: screen.agent } : {}),
    ...(screen.screen ? { screen: screen.screen } : {}),
  });
  await context.addInitScript((key) => {
    localStorage.setItem('entrance', 'seen');
    if (!sessionStorage.getItem(key)) localStorage.setItem('visit', '["offered"]');
  }, isNew);
  const page = await context.newPage();
  if (screen.notch) await giveItANotch(page, screen.notch);
  let state = 'opening';
  const where = () => `${locale} ${theme} ${width}×${height}: ${state}`;
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type()))
      say(`the browser says: ${message.text().slice(0, 140)}`, where());
  });
  page.on('pageerror', (error) => {
    say(`it fails: ${error.message}`, where());
  });
  await page.goto(`${site}/${locale}/world`);
  await isComplete(page);
  await page.waitForTimeout(800);
  for (const [name, get] of statesOf(page, locale)) {
    state = name;
    /* oxlint-disable no-await-in-loop -- one after another */
    try {
      await get();
    } catch (error) {
      say(
        `cannot be opened: ${name}`,
        `${where()} ${error instanceof Error ? error.message.slice(0, 80) : ''}`,
      );
    }
    await page.waitForTimeout(500);
    const faults = [
      ...(await page.evaluate(outOfPlace)),
      ...(await page.evaluate(faultsOfThePage)),
    ];
    /* oxlint-enable no-await-in-loop */
    for (const fault of faults) say(fault, where());
  }
  await context.close();
}

/** Some at a time, so that the computer can still be used. */
async function work(): Promise<void> {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    // oxlint-disable-next-line no-await-in-loop -- one after another
    await look(job);
  }
}
await Promise.all(Array.from({ length: 6 }, work));
await browser.close();

for (const [fault, where] of [...seen].toSorted(([, one], [, other]) => other.length - one.length))
  console.log(
    `${String(where.length).padStart(4)} ×  ${fault}\n        ${where.slice(0, 3).join(' · ')}`,
  );
console.log(
  `${seen.size} faults in ${many} visits, ${Math.round((performance.now() - began) / 1000)} s`,
);
process.exitCode = seen.size > 0 ? 1 : 0;
