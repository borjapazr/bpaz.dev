/**
 * Goes through every page, in each language, by day and by night and on every screen, and says what an eye would not
 * forgive: letters that are cut, things over other things, buttons that are too small for a finger, and complaints of the
 * browser. The journeys look at some of it in each change. This looks at all of it, before a version goes out.
 *
 * Usage: `pnpm preview:phone` in another terminal, and `node tools/measure/pages.ts [http://localhost:3100]`
 */
import { chromium } from '@playwright/test';

import { giveItANotch } from '../../apps/web/e2e/notch.ts';
import { outOfPlace } from '../../apps/web/e2e/out-of-place.ts';
import { prerenderedPages } from '../../apps/web/src/shared/i18n/prerendered-pages.ts';
import { faultsOfThePage } from './faults.ts';

const [site = 'http://localhost:3100'] = process.argv.slice(2);
const screens = [
  [320, 568],
  [390, 844],
  [430, 932],
  [768, 1024],
  // Lying down, and with the bars of its browser
  [844, 340],
  [667, 330],
  // The same with a notch at each side and a line at the foot
  [852, 331, 59],
  [1080, 810],
  [1280, 720],
  [1920, 1080],
  [2560, 1440],
  [3840, 2160],
] as const;
/** The places of the map are another matter: see `map.ts`. */
const addresses = prerenderedPages.map(({ path }) => path).filter((path) => !/\/world/.test(path));
const jobs = [...addresses, '/es/nothing-here'].flatMap((address) =>
  (['light', 'dark'] as const).map((theme) => ({ address, theme })),
);

/** Each fault, and where it has been seen. */
const seen = new Map<string, string[]>();
const say = (fault: string, where: string) => {
  seen.set(fault, [...(seen.get(fault) ?? []), where]);
};
const browser = await chromium.launch();

async function look({ address, theme }: (typeof jobs)[number]): Promise<void> {
  const page = await browser.newPage({ colorScheme: theme, reducedMotion: 'reduce' });
  page.on('console', (message) => {
    const isExpected = address.endsWith('nothing-here') && message.text().includes('404');
    // Without a graphics card the browser talks to whoever writes it, and not to us
    const isOurs = !isExpected && !message.text().includes('GL Driver Message');
    if (['error', 'warning'].includes(message.type()) && isOurs)
      say(`the browser says: ${message.text().slice(0, 140)}`, `${address} ${theme}`);
  });
  page.on('pageerror', (error) => {
    say(`it fails: ${error.message}`, `${address} ${theme}`);
  });
  await page.goto(site + address, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height, side = 0] of screens) {
    /* oxlint-disable no-await-in-loop -- one after another */
    await page.setViewportSize({ width, height });
    await giveItANotch(page, { left: side, right: side, bottom: side && 21 });
    await page.waitForTimeout(60);
    const faults = [
      ...(await page.evaluate(outOfPlace)),
      ...(await page.evaluate(faultsOfThePage)),
    ];
    /* oxlint-enable no-await-in-loop */
    for (const fault of faults) say(fault, `${address} ${theme} ${width}×${height}`);
  }
  await page.close();
}

/** Some at a time, so that the computer can still be used. */
async function work(): Promise<void> {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    // oxlint-disable-next-line no-await-in-loop -- one after another
    await look(job);
  }
}
const [many, began] = [jobs.length, performance.now()];
await Promise.all(Array.from({ length: 8 }, work));
await browser.close();

for (const [fault, where] of [...seen].toSorted(([, one], [, other]) => other.length - one.length))
  console.log(
    `${String(where.length).padStart(4)} ×  ${fault}\n        ${where.slice(0, 3).join(' · ')}`,
  );
console.log(
  `${seen.size} faults in ${many} pages on ${screens.length} screens, ${Math.round((performance.now() - began) / 1000)} s`,
);
process.exitCode = seen.size > 0 ? 1 : 0;
