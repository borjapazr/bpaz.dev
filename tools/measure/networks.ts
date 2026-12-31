/**
 * What somebody waits with each network, from the good one at home to a train that loses it: the first page, the way into
 * the map from there, and what travels. It fails when the map does not come, or when something fails and nobody says it.
 *
 * Usage: `pnpm preview:phone` in another terminal, and `node tools/measure/networks.ts [http://localhost:3100]`
 */
import { type CDPSession, chromium, devices } from '@playwright/test';

import { clock, noteWhen, whenItOpened } from './when.ts';

const [site = 'http://localhost:3100'] = process.argv.slice(2);

interface Network {
  readonly name: string;
  /** Megabits in a second, and milliseconds until something answers. */
  readonly speed: number;
  readonly late: number;
  /** For how long it goes away while the map is on its way, in milliseconds. */
  readonly goesFor?: number;
}
const networks: readonly Network[] = [
  { name: 'fibre', speed: 300, late: 5 },
  { name: '5G', speed: 100, late: 20 },
  { name: 'good 4G', speed: 20, late: 50 },
  { name: 'bad 4G', speed: 4, late: 150 },
  { name: '3G', speed: 1.6, late: 300 },
  { name: 'a train', speed: 8, late: 200, goesFor: 6000 },
];
/** Where one goes after coming in, to hear what sounds there. */
const walk = ['frades', 'santiago', 'vigo', 'fiesta', 'coruna', 'arteixo'] as const;

const megas = (bytes: number) => (bytes / 1e6).toFixed(1);
const wait = (time: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, time);
  });

async function beOn(door: CDPSession, { speed, late }: Network, offline = false): Promise<void> {
  const bytes = (speed * 1_000_000) / 8;
  const rate = { downloadThroughput: bytes, uploadThroughput: bytes / 3, latency: late };
  await door.send('Network.emulateNetworkConditions', { offline, ...rate });
}

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'],
});

async function travel(network: Network): Promise<Record<string, string | number>> {
  const { defaultBrowserType: _, ...phone } = devices['iPhone 14 Pro'];
  const context = await browser.newContext(phone);
  await context.addInitScript(() => {
    localStorage.setItem('entrance', 'seen');
    localStorage.setItem('visit', '["offered"]');
  });
  await context.addInitScript(noteWhen);
  const page = await context.newPage();
  const door = await context.newCDPSession(page);
  const failures: string[] = [];
  page.on('pageerror', ({ message }) => {
    failures.push(message);
  });
  const came: { readonly at: number; readonly bytes: number; readonly isSound: boolean }[] = [];
  const urls = new Map<string, string>();
  door.on('Network.responseReceived', ({ requestId, response }) => {
    urls.set(requestId, response.url);
  });
  door.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
    const isSound = urls.get(requestId)?.includes('/sounds/') ?? false;
    came.push({ at: clock(), bytes: encodedDataLength, isSound });
  });
  await door.send('Network.enable');
  await door.send('Emulation.setCPUThrottlingRate', { rate: 2 });
  await beOn(door, network);

  await page.goto(`${site}/es`, { waitUntil: 'commit', timeout: 60_000 });
  const painted = await page.evaluate(
    async () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list) => {
          resolve(list.getEntries().at(-1)?.startTime ?? 0);
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      }),
  );
  // What it takes to read who he is
  await wait(4000);
  const pressed = clock();
  await page.locator('nav a[href^="/es/world"]').last().click({ timeout: 60_000 });
  if (network.goesFor) {
    await wait(700);
    await beOn(door, network, true);
    await wait(network.goesFor);
    await beOn(door, network);
  }
  let [seen, whole, open] = ['never', 'never', Infinity];
  try {
    const { ready, complete } = await whenItOpened(page, 150_000);
    [seen, whole] = [
      ((ready - pressed) / 1000).toFixed(1),
      ((complete - pressed) / 1000).toFixed(1),
    ];
    open = complete;
  } catch {
    failures.push('the map did not come');
  }
  const sizeOf = (all: typeof came) => all.reduce((sum, { bytes }) => sum + bytes, 0);
  const onArrival = came.filter(({ at }) => at <= open);
  for (const place of walk) {
    /* oxlint-disable no-await-in-loop -- one walks from one to the next */
    await page.evaluate((to) => {
      history.pushState({}, '', `/es/world/${to}`);
    }, place);
    await wait(2500);
    /* oxlint-enable no-await-in-loop */
  }
  await context.close();
  if (failures.length > 0) process.exitCode = 1;
  return {
    'first page, s': (painted / 1000).toFixed(1),
    'the map is seen, s': seen,
    'it is whole, s': whole,
    'came, MB': megas(sizeOf(onArrival)),
    'of it sounds, MB': megas(sizeOf(onArrival.filter(({ isSound }) => isSound))),
    'sounds after 6 places, MB': megas(sizeOf(came.filter(({ isSound }) => isSound))),
    fails: failures.join(' · ') || '-',
  };
}

const rows = await Promise.all(
  networks.map(async (network) => [network.name, await travel(network)] as const),
);
await browser.close();
console.table(Object.fromEntries(rows));
