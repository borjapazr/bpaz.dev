/**
 * Says what the map costs, on a computer and on a phone: what it takes to open it, what is drawn in each place and how
 * many times in a second, and what is left in memory after going in and out of it four times. It fails when each visit
 * leaves something behind. The rest has no right answer: it is to be compared with the version before, one after the other.
 *
 * Usage: `pnpm preview:phone` in another terminal, and `node tools/measure/world.ts [http://localhost:3100] [places…]`
 *
 * It takes the graphics card of this computer, which is quicker than the one of a phone. The number of drawings, of
 * triangles and of kilobytes is the same everywhere.
 */
import {
  type BrowserContext,
  type CDPSession,
  chromium,
  devices,
  type Page,
} from '@playwright/test';

import { clock, noteWhen, whenItOpened } from './when.ts';

const [site = 'http://localhost:3100', ...asked] = process.argv.slice(2);
const places = asked.length > 0 ? asked : ['', 'frades', 'santiago', 'vigo', 'arteixo', 'fiesta'];
const screens = [
  { name: 'phone', options: { ...devices['iPhone 14 Pro'], defaultBrowserType: undefined } },
  { name: 'computer', options: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 } },
] as const;
const visits = 4;

interface Counted {
  /** Pictures of the map, orders to draw something and triangles, since the page was opened. */
  drawings: number;
  orders: number;
  triangles: number;
}
declare global {
  // eslint-disable-next-line no-var -- it is how a global is declared
  var counted: Counted;
}

/** It runs inside the page before anything of it, and counts what is asked of the card. */
function count(): void {
  localStorage.setItem('entrance', 'seen');
  localStorage.setItem('visit', '["offered"]');
  const counted: Counted = { drawings: 0, orders: 0, triangles: 0 };
  globalThis.counted = counted;
  let [turn, last] = [0, -1];
  const tick = () => {
    turn++;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  const card = WebGL2RenderingContext.prototype;
  const note = (context: WebGL2RenderingContext, mode: number, corners: number, copies = 1) => {
    // The plan of the other pages also has a canvas with a card. The one of the map has a name
    const { canvas } = context;
    if (!(canvas instanceof HTMLCanvasElement) || !canvas.hasAttribute('aria-label')) return;
    if (turn !== last) counted.drawings++;
    last = turn;
    counted.orders++;
    if (mode === context.TRIANGLES) counted.triangles += (corners / 3) * copies;
  };
  // oxlint-disable-next-line typescript/unbound-method -- each one is called with the card that it is asked of
  const { drawArrays, drawArraysInstanced, drawElements, drawElementsInstanced } = card;
  card.drawArrays = function draw(...order) {
    note(this, order[0], order[2]);
    drawArrays.apply(this, order);
  };
  card.drawArraysInstanced = function draw(...order) {
    note(this, order[0], order[2], order[3]);
    drawArraysInstanced.apply(this, order);
  };
  card.drawElements = function draw(...order) {
    note(this, order[0], order[1]);
    drawElements.apply(this, order);
  };
  card.drawElementsInstanced = function draw(...order) {
    note(this, order[0], order[1], order[4]);
    drawElementsInstanced.apply(this, order);
  };
}

/** A locator lets go of what it finds. `waitForSelector` keeps it, and with it a whole map that has already gone. */
const isComplete = async (page: Page) => {
  await page.locator('[data-state="complete"]').waitFor({ state: 'attached', timeout: 60_000 });
};

const seconds = (time: number) => (time / 1000).toFixed(2);

/** From an empty cache, what a visitor waits and what travels. */
async function open(context: BrowserContext): Promise<string> {
  const page = await context.newPage();
  const talk = await context.newCDPSession(page);
  await talk.send('Network.enable');
  const came: { readonly at: number; readonly bytes: number }[] = [];
  talk.on('Network.loadingFinished', ({ encodedDataLength }) => {
    came.push({ at: clock(), bytes: encodedDataLength });
  });
  const began = clock();
  await page.goto(`${site}/es/world`);
  const { ready, complete } = await whenItOpened(page, 60_000);
  await page.close();
  // The towns with all their windows begin to come as soon as it is open, and nobody waits for them
  const bytes = came.reduce((sum, one) => sum + (one.at <= complete ? one.bytes : 0), 0);
  return `can be moved in ${seconds(ready - began)} s, complete in ${seconds(complete - began)} s, ${(bytes / 2 ** 20).toFixed(1)} MB`;
}

/** What each picture costs in a place, turning round it, and how many there are in a second. */
async function look(context: BrowserContext, place: string): Promise<string> {
  const page = await context.newPage();
  await page.goto(`${site}/es/world/${place}?moment=midday&weather=clear`);
  await isComplete(page);
  // Who lives there comes last, and so does the town with all its windows
  await page.waitForTimeout(4000);
  await page.locator('canvas[aria-label]').focus();
  await page.keyboard.down('Shift');
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(400);
  const spin = async () =>
    page.evaluate(
      async () =>
        new Promise<Counted & { lasts: number }>((resolve) => {
          const [before, began] = [{ ...globalThis.counted }, performance.now()];
          setTimeout(() => {
            const { drawings, orders, triangles } = globalThis.counted;
            resolve({
              drawings: drawings - before.drawings,
              orders: orders - before.orders,
              triangles: triangles - before.triangles,
              lasts: (performance.now() - began) / 1000,
            });
          }, 1500);
        }),
    );
  const { drawings, orders, triangles, lasts } = await spin();
  await page.close();
  const each = (what: number) => Math.round(what / Math.max(1, drawings));
  return [
    `${String(Math.round(drawings / lasts)).padStart(3)} a second`,
    `${String(each(orders)).padStart(4)} orders`,
    `${String(Math.round(each(triangles) / 1000)).padStart(5)}k triangles`,
  ].join('  ');
}

interface Left {
  readonly nodes: number;
  readonly listeners: number;
  readonly megabytes: number;
  readonly cards: number;
  readonly programs: number;
  readonly sounds: number;
}

/** How many things of a kind are still alive, once all that nobody uses is gone. */
async function alive(talk: CDPSession, kind: string): Promise<number> {
  const { result } = await talk.send('Runtime.evaluate', { expression: `${kind}.prototype` });
  const { objects } = await talk.send('Runtime.queryObjects', {
    prototypeObjectId: result.objectId ?? '',
  });
  const { result: many } = await talk.send('Runtime.callFunctionOn', {
    objectId: objects.objectId ?? '',
    functionDeclaration: 'function () { return this.length; }',
    returnByValue: true,
  });
  await talk.send('Runtime.releaseObject', { objectId: objects.objectId ?? '' });
  return Number(many.value);
}

async function whatIsLeft(talk: CDPSession): Promise<Left> {
  await talk.send('HeapProfiler.collectGarbage');
  const { metrics } = await talk.send('Performance.getMetrics');
  const metric = (wanted: string) => metrics.find(({ name }) => name === wanted)?.value ?? 0;
  return {
    nodes: metric('Nodes'),
    listeners: metric('JSEventListeners'),
    megabytes: metric('JSHeapUsedSize') / 2 ** 20,
    cards: await alive(talk, 'WebGL2RenderingContext'),
    programs: await alive(talk, 'WebGLProgram'),
    sounds: await alive(talk, 'AudioBuffer'),
  };
}

/** Goes into the map and back to the page, again and again, as somebody who reads would. */
async function visit(context: BrowserContext): Promise<readonly Left[]> {
  const page = await context.newPage();
  const talk = await context.newCDPSession(page);
  await talk.send('Performance.enable');
  await page.goto(`${site}/es`);
  const all: Left[] = [];
  for (let time = 0; time < visits; time++) {
    /* oxlint-disable no-await-in-loop -- one after another */
    await page.locator('a[href="/es/world"]:visible').first().click();
    await isComplete(page);
    // With its sound: a press on the map is what begins it, and each one that opens takes megabytes
    await page.locator('canvas[aria-label]').click({ position: { x: 180, y: 320 } });
    await page.waitForTimeout(3000);
    await page
      .locator('nav a[href="/es"]:visible, [data-jen] a[href="/es"]:visible')
      .last()
      .click();
    await page.waitForURL('**/es');
    await page.waitForTimeout(2500);
    all.push(await whatIsLeft(talk));
    /* oxlint-enable no-await-in-loop */
  }
  await page.close();
  return all;
}

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'],
});
const leaks: string[] = [];
for (const { name, options } of screens) {
  /* oxlint-disable no-await-in-loop -- together they would share the card, and the numbers would be of nobody */
  const context = async () => {
    const one = await browser.newContext(options);
    await one.addInitScript(count);
    await one.addInitScript(noteWhen);
    return one;
  };
  const [empty, warm, again] = [await context(), await context(), await context()];
  console.log(`\n${name}\n  ${'the first time'.padEnd(16)}${await open(empty)}`);
  await empty.close();
  for (const place of places)
    console.log(`  ${(place || 'the whole').padEnd(16)}${await look(warm, place)}`);
  await warm.close();
  const left = await visit(again);
  await again.close();
  for (const [index, one] of left.entries()) {
    const kinds = Object.entries(one).map(([kind, many]) => `${Number(many).toFixed(0)} ${kind}`);
    console.log(`  ${`after visit ${index + 1}`.padEnd(16)}${kinds.join(', ')}`);
  }
  // The first one brings what stays: letters, texts, code. From then on nothing should, and something that grows once may
  // be the last card that was open. What grows with every visit is what nobody has let go of
  const [, second, third, fourth] = left;
  if (!second || !third || !fourth) continue;
  for (const [kind, slack] of [
    ['nodes', 30],
    ['listeners', 6],
    ['megabytes', 2],
    ['cards', 0],
    ['programs', 0],
    ['sounds', 0],
  ] as const) {
    const more = [third[kind] - second[kind], fourth[kind] - third[kind]];
    if (Math.min(...more) > slack)
      leaks.push(`${name}: ${more.map((many) => many.toFixed(0)).join(' and ')} more ${kind}`);
  }
  /* oxlint-enable no-await-in-loop */
}
await browser.close();
console.log(leaks.length > 0 ? `\nLEAKS\n  ${leaks.join('\n  ')}` : '\nNothing is left behind');
process.exitCode = leaks.length > 0 ? 1 : 0;
