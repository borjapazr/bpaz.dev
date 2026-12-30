/**
 * The same places in two versions of the map, by day and at night, one picture over the other, with nobody moving. What has
 * been broken without anybody noticing is here. One of them is always the one on the air, and not the last try: two versions
 * with the same fault are the same to the last dot.
 *
 * In decibels: with 45 nobody tells one from the other, and under 38 it has to be looked at. Those are left in
 * `test-results/versions`, the first one, the second one and where they differ.
 *
 * Usage: each version in its port, and
 * `pnpm sweep:versions http://localhost:3100 http://localhost:3200 [computer|phone] [places…]`
 */
import { mkdir, writeFile } from 'node:fs/promises';

import {
  type Browser,
  type BrowserContextOptions,
  chromium,
  devices,
  type Page,
} from '@playwright/test';

import { placeIds } from '../../packages/contracts/src/index.ts';

/** What is spent on each one is not the same: see `inHand`. */
const screens: ReadonlyMap<string, BrowserContextOptions> = new Map([
  ['computer', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }],
  ['phone', { ...devices['iPhone 14 Pro'], defaultBrowserType: undefined }],
]);

const [one, other, ...asked] = process.argv.slice(2);
if (!one || !other) throw new Error('Two addresses: the one on the air and the new one');
const named = asked.filter((word) => screens.has(word));
const chosen = asked.filter((word) => !screens.has(word));
const places = chosen.length > 0 ? chosen : ['', ...placeIds];
const moments = ['midday', 'night'] as const;
const folder = 'test-results/versions';
/** Under this somebody has to look at it. */
const alike = 38;
/** As many places at once as the card of a computer can draw without being late. */
const atOnce = 2;
/** The map never has more dots than these for each one of the page. */
const sharpest = 1.75;
/** Pictures in a row that have to be the same, one each half of a second. What comes the last comes when nothing else does. */
const still = 5;
/** Pictures before saying that something never stops. */
const patience = 60;

/** Only the map. What is over it is still there: without the card, the map would go to the middle of the screen. */
const onlyTheMap = `body > :not(main), main > :not([data-state]), [data-state] > :not(canvas, :has(> canvas)) {
  opacity: 0 !important;
  transition: none !important;
}`;

async function open(browser: Browser, screen: string): Promise<Page> {
  const context = await browser.newContext({ ...screens.get(screen), reducedMotion: 'reduce' });
  await context.addInitScript(() => {
    localStorage.setItem('entrance', 'seen');
    localStorage.setItem('visit', '["offered"]');
    localStorage.setItem('sound', 'off');
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date('2026-11-12T12:00:00Z'));
  return page;
}

/** With too much to do, the map gives dots away for a while. Next to another that has all of them, it looks blurred. */
const hasAllItsDots = (page: Page): Promise<boolean> =>
  page.locator('[data-state] canvas').evaluate((map: HTMLCanvasElement, most) => {
    const each = Math.min(most, devicePixelRatio);
    return map.width > map.clientWidth * each - 2;
  }, sharpest);

/**
 * Once nothing changes any more. The fire of a festival, a buoy or the leaves of the autumn come the last, and later in one
 * of the two: that is not a difference.
 */
async function pictureOf(page: Page, address: string): Promise<string> {
  await page.goto(address);
  await page.locator('[data-state="complete"]').waitFor({ state: 'attached', timeout: 90_000 });
  await page.waitForLoadState('networkidle');
  let last = '';
  let alikeInARow = 0;
  /* oxlint-disable no-await-in-loop -- each picture is looked at with the one before it */
  for (let taken = 0; taken < patience; taken++) {
    const picture = await page.screenshot({ style: onlyTheMap });
    const now = picture.toString('base64');
    alikeInARow = now === last ? alikeInARow + 1 : 1;
    if (alikeInARow >= still && (await hasAllItsDots(page))) return now;
    last = now;
    await page.waitForTimeout(500);
  }
  /* oxlint-enable no-await-in-loop */
  throw new Error(`${address} is never still, or never sharp`);
}

/** Runs inside of an empty page, that knows how to open a picture. */
async function compare(pictures: readonly string[]) {
  const [before, after] = await Promise.all(
    pictures.map(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      return image;
    }),
  );
  if (!before || !after) throw new Error('Two pictures are compared, and one is missing');
  const { width, height } = before;
  const canvas = Object.assign(document.createElement('canvas'), { width: width * 3, height });
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) throw new Error('This browser cannot draw');
  pen.drawImage(before, 0, 0);
  pen.drawImage(after, width, 0);
  const [here, there] = [
    pen.getImageData(0, 0, width, height).data,
    pen.getImageData(width, 0, width, height),
  ];
  let sum = 0;
  for (let at = 0; at < here.length; at++) {
    if (at % 4 === 3) continue;
    const apart = Math.abs((here[at] ?? 0) - (there.data[at] ?? 0));
    sum += apart * apart;
    there.data[at] = Math.min(255, apart * 4);
  }
  pen.putImageData(there, width * 2, 0);
  const error = sum / (width * height * 3);
  return {
    decibels: error === 0 ? 99 : 10 * Math.log10(255 ** 2 / error),
    picture: canvas.toDataURL('image/jpeg', 0.85).split(',')[1] ?? '',
  };
}

await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
});
const different: { readonly name: string; readonly decibels: number }[] = [];
async function work(
  screen: string,
  waiting: { readonly place: string; readonly moment: string }[],
): Promise<void> {
  const [left, right, table] = await Promise.all([
    open(browser, screen),
    open(browser, screen),
    browser.newPage(),
  ]);
  for (let next = waiting.shift(); next; next = waiting.shift()) {
    const { place, moment } = next;
    const path = `/es/world/${place}?moment=${moment}&weather=clear`;
    /* oxlint-disable no-await-in-loop -- one after another, in as many places at once as have been said */
    const pictures = await Promise.all([
      pictureOf(left, `${one}${path}`),
      pictureOf(right, `${other}${path}`),
    ]);
    const { decibels, picture } = await table.evaluate(compare, pictures);
    const name = `${screen}-${place || 'the-whole'}-${moment}`;
    if (decibels < alike) {
      different.push({ name, decibels });
      await writeFile(`${folder}/${name}.jpg`, Buffer.from(picture, 'base64'));
    }
    /* oxlint-enable no-await-in-loop */
  }
  await Promise.all([left.context().close(), right.context().close(), table.close()]);
}
const looked = named.length > 0 ? named : [...screens.keys()];
for (const screen of looked) {
  const waiting = places.flatMap((place) => moments.map((moment) => ({ place, moment })));
  // oxlint-disable-next-line no-await-in-loop -- one screen after another: the card is one
  await Promise.all(Array.from({ length: atOnce }, () => work(screen, waiting)));
}
await browser.close();
const total = looked.length * places.length * moments.length;

for (const { name, decibels } of different.toSorted((a, b) => a.decibels - b.decibels))
  console.log(`  ${name.padEnd(36)}${decibels.toFixed(1)}`);
console.log(
  different.length > 0
    ? `\nLOOK AT THEM: ${different.length} of ${total}, in ${folder}`
    : `\n${total} pictures, and nobody could tell one version from the other`,
);
process.exitCode = different.length > 0 ? 1 : 0;
