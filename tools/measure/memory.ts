/**
 * Says how much memory the map takes where a phone looks at it: in the process that draws, which is one for all of the
 * page. iOS closes it when it takes too much, and the map goes with it. So here it is closed too, to see that the map comes
 * back, and how much it weighs then. It fails when something is over its limit, or when each visit leaves something.
 *
 * It weighs the engine of Safari, which is the one that keeps everything that nobody deletes, with a tool of macOS. On
 * another system it only counts what the map has on the card, which is the same everywhere.
 *
 * Usage: `pnpm preview:phone` in another terminal, and `pnpm measure:memory [http://localhost:3100] [phone|tablet|computer]`
 */
import { execFile, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { type BrowserContextOptions, devices, type Page, webkit } from '@playwright/test';

const run = promisify(execFile);
const [site = 'http://localhost:3100', only] = process.argv.slice(2);
const isMac = process.platform === 'darwin';

/** Megabytes that nobody should be over. They are what it takes today, and some room for what is never the same twice. */
interface Limits {
  /** The home page, for who goes down it while it is still being drawn. */
  readonly home: number;
  /** The map, once it is open and still. */
  readonly map: number;
  /** At any moment. */
  readonly ever: number;
  /** On the home page, after going in and out. */
  readonly after: number;
  /** The map of a device where it did not fit. In a phone nothing under three hundred is closed. */
  readonly light: number;
  /** The pictures that the map has on the card, without what the browser adds. */
  readonly textures: number;
  /** And with the lights of the windows, that are only open when it is dark. */
  readonly atNight: number;
}
const screens: readonly {
  readonly name: string;
  readonly options: BrowserContextOptions;
  readonly limits: Limits;
}[] = [
  {
    name: 'phone',
    options: { ...devices['iPhone 14 Pro'] },
    limits: { home: 380, map: 460, ever: 680, after: 300, light: 290, textures: 120, atNight: 145 },
  },
  {
    name: 'tablet',
    options: { ...devices['iPad Pro 11 landscape'] },
    limits: {
      home: 540,
      map: 650,
      ever: 1150,
      after: 460,
      light: 330,
      textures: 130,
      atNight: 145,
    },
  },
  {
    name: 'computer',
    options: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
    limits: {
      home: 640,
      map: 1290,
      ever: 1850,
      after: 600,
      light: 400,
      textures: 350,
      atNight: 450,
    },
  },
];

/** What webgl-memory adds to a card. See its README. */
interface Counted {
  getMemoryInfo(): { readonly memory: Readonly<Record<'texture' | 'buffer', number>> };
}

const drawing = (): readonly number[] =>
  execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
    .split('\n')
    .filter((line) => /ms-playwright.*webkit.*GPU/i.test(line))
    .map((line) => Number(line.trim().split(/\s+/)[0]));

const units = new Map([
  ['KB', 1 / 1024],
  ['MB', 1],
  ['GB', 1024],
]);
async function weigh(pid: number): Promise<number> {
  try {
    const { stdout } = await run('footprint', ['-p', String(pid)]);
    const [, many, unit = ''] = /Footprint: ([\d.]+) (KB|MB|GB)/.exec(stdout) ?? [];
    return Number(many) * (units.get(unit) ?? Number.NaN);
  } catch {
    // It has just been closed
    return Number.NaN;
  }
}

/** Looks at the scale all the time: what closes a page is a moment. */
function createScale(others: ReadonlySet<number>) {
  let most = 0;
  const over = new AbortController();
  const mine = () => drawing().find((pid) => !others.has(pid));
  const watching = (async () => {
    while (!over.signal.aborted) {
      const pid = mine();
      /* oxlint-disable no-await-in-loop -- one look after another */
      const now = pid === undefined ? Number.NaN : await weigh(pid);
      if (now > most) most = now;
      await new Promise((resolve) => {
        setTimeout(resolve, 60);
      });
      /* oxlint-enable no-await-in-loop */
    }
  })();
  return {
    pid: mine,
    /** Once it is still. What somebody leaves takes some seconds to be given back, and a single look finds it or not. */
    async still() {
      let least = Number.NaN;
      for (let look = 0; look < 8; look++) {
        /* oxlint-disable no-await-in-loop -- one look after another */
        const now = await weigh(mine() ?? -1);
        if (!(now >= least)) least = now;
        await new Promise((resolve) => {
          setTimeout(resolve, 400);
        });
        /* oxlint-enable no-await-in-loop */
      }
      return least;
    },
    get most() {
      return most;
    },
    async stop() {
      over.abort();
      await watching;
    },
  };
}

/** As somebody does who does not wait for the drawing to be finished. It runs inside of the page. */
const goUpAndDown = async (): Promise<void> => {
  const began = performance.now();
  await new Promise<void>((resolve) => {
    const step = (now: number) => {
      const turns = (now - began) / 2000;
      scrollTo(0, 450 * (1 - Math.cos(turns * Math.PI * 2)));
      if (turns < 2) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
};

const isComplete = async (page: Page) => {
  await page.locator('[data-state="complete"]').waitFor({ state: 'attached', timeout: 90_000 });
};
const goIn = async (page: Page) => {
  await page.locator('a[href="/es/world"]:visible').first().click();
  await isComplete(page);
};
const goOut = async (page: Page) => {
  await page.locator('nav a[href="/es"]:visible, [data-jen] a[href="/es"]:visible').last().click();
  await page.waitForURL('**/es');
};

/** What the map has on the card, in megabytes. */
const onTheCard = async (page: Page) => {
  const { texture, buffer } = await page.locator('canvas[aria-label]').evaluate((canvas) => {
    const card = canvas instanceof HTMLCanvasElement ? canvas.getContext('webgl2') : null;
    const counted: Counted | null | undefined = card?.getExtension('GMAN_webgl_memory');
    return counted?.getMemoryInfo().memory ?? { texture: Number.NaN, buffer: Number.NaN };
  });
  return { pictures: texture / 2 ** 20, shapes: buffer / 2 ** 20 };
};
/** Without this it weighs one thing in the morning and another one at noon. */
const noon = '2026-06-21T12:00:00+02:00';

/** How much more the same thing may weigh from one look to another. More than this after some visits is something that stays. */
const wobble = 1.2;
/**
 * Milliseconds that Safari keeps what has just been closed, in case somebody asks for the same. It is not a leak, and it is
 * not of the map either: weighed before, two hundred megabytes of what was already over were counted as its own. The most
 * that it ever takes is looked at all the time, with its own limit.
 */
const untilItIsGivenBack = 15_000;
const visits = 6;

const complaints: string[] = [];
const megabytes = (many: number) => (Number.isNaN(many) ? '    ' : `${Math.round(many)} MB`);

for (const { name, options, limits } of screens.filter((screen) => !only || screen.name === only)) {
  /* oxlint-disable no-await-in-loop -- one after another: together nobody would know who weighs what */
  const others = new Set(isMac ? drawing() : []);
  const browser = await webkit.launch();
  const context = await browser.newContext(options);
  await context.addInitScript({ path: fileURLToPath(import.meta.resolve('webgl-memory')) });
  await context.addInitScript(() => {
    localStorage.setItem('entrance', 'seen');
    localStorage.setItem('visit', '["offered"]');
    localStorage.setItem('sound', 'off');
  });
  const page = await context.newPage();
  const scale = isMac ? createScale(others) : null;
  const say = async (what: string, limit = Infinity, now?: number): Promise<void> => {
    const weighs = now ?? (await scale?.still()) ?? Number.NaN;
    const isOver = weighs > limit;
    if (isOver)
      complaints.push(`${name}: ${what} takes ${megabytes(weighs)}, over ${megabytes(limit)}`);
    console.log(
      `  ${what.padEnd(28)}${megabytes(weighs).padStart(8)}${isOver ? `   OVER ${megabytes(limit)}` : ''}`,
    );
  };
  console.log(`\n${name}`);
  await page.clock.setFixedTime(noon);
  await page.goto(`${site}/es`);
  await page.evaluate(goUpAndDown);
  await say('going down the home page', limits.home, scale?.most);
  await say('the home page');
  await goIn(page);
  await page.waitForTimeout(untilItIsGivenBack);
  await say('the map', limits.map);
  const { pictures, shapes } = await onTheCard(page);
  await say('  of it, its pictures', limits.textures, pictures);
  await say('  and its shapes', Infinity, shapes);

  for (const place of ['santiago', 'vigo', 'arteixo']) {
    await page.evaluate((to) => {
      history.pushState({}, '', to);
    }, `/es/world/${place}`);
    await page.waitForTimeout(untilItIsGivenBack);
    await say(place, limits.map);
  }
  const { width = 0, height = 0 } = page.viewportSize() ?? {};
  for (const turned of [
    { width: height, height: width },
    { width, height },
    { width: height, height: width },
    { width, height },
  ]) {
    await page.setViewportSize(turned);
    await page.waitForTimeout(900);
  }
  await page.waitForTimeout(untilItIsGivenBack);
  await say('turned four times', limits.map);
  await page.evaluate(() => {
    history.pushState({}, '', '/es/world?moment=night');
  });
  await page.waitForTimeout(untilItIsGivenBack);
  await say('at night', limits.map);
  await say('  of it, its pictures', limits.atNight, (await onTheCard(page)).pictures);

  await goOut(page);
  await page.waitForTimeout(untilItIsGivenBack);
  const once = (await scale?.still()) ?? Number.NaN;
  await say('at home after a visit', limits.after, once);
  for (let visit = 1; visit < visits; visit++) {
    await goIn(page);
    await page.waitForTimeout(500);
    await goOut(page);
    await page.waitForTimeout(1500);
  }
  await page.waitForTimeout(untilItIsGivenBack);
  await say(`at home after ${visits} visits`, once * wobble);

  const pid = scale?.pid();
  if (pid !== undefined) {
    await goIn(page);
    await page.waitForTimeout(1500);
    process.kill(pid, 'SIGKILL');
    // It has to go first: until it is known, the map says that it is complete
    await page.locator('[data-state="loading"]').waitFor({ state: 'attached', timeout: 15_000 });
    await isComplete(page);
    await page.waitForTimeout(untilItIsGivenBack);
    await say('back, and lighter', limits.light);
  }
  if (scale) await say('the most that it ever took', limits.ever, scale.most);
  await scale?.stop();
  await browser.close();
  /* oxlint-enable no-await-in-loop */
}
console.log(
  complaints.length > 0 ? `\nTOO MUCH\n  ${complaints.join('\n  ')}` : '\nEverything fits',
);
process.exitCode = complaints.length > 0 ? 1 : 0;
