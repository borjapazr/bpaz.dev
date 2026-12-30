import { expect, type Page, test } from '@playwright/test';

import { askJen } from './ask-jen.ts';
import { comesBack } from './known-visitor.ts';

/**
 * What goes wrong in the hands of people: networks that are slow, that lose things or that go away, computers without
 * a graphics card, phones that take it back, and browsers with something that nobody has seen yet.
 */

const map = (page: Page) => page.locator('[data-state]').first();
const isComplete = async (page: Page) => {
  await expect(map(page)).toHaveAttribute('data-state', 'complete', { timeout: 90_000 });
};

/*
 * What runs inside of the page, before anything of ours. They are written as text because they talk to the browser
 * itself, and change what it has.
 */

/** Notes every program that the card is asked for, to look at them at the end. */
const noteShaders = `
  window.noted = [];
  const link = WebGL2RenderingContext.prototype.linkProgram;
  WebGL2RenderingContext.prototype.linkProgram = function (program) {
    link.call(this, program);
    window.noted.push({ gl: this, program });
  };`;
/** How many there are, and what the card says of the ones that are wrong. */
const readShaders = `({
  count: window.noted.length,
  wrong: window.noted.flatMap(({ gl, program }) =>
    gl.isContextLost() || gl.getProgramParameter(program, gl.LINK_STATUS)
      ? []
      : [gl.getProgramInfoLog(program) || 'It does not say why']),
})`;
const withoutCard = `
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    return kind.startsWith('webgl') ? null : getContext.call(this, kind, ...rest);
  };`;
const keepCard = `
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...asked) {
    const context = getContext.apply(this, asked);
    if (context instanceof WebGL2RenderingContext) window.card = context;
    return context;
  };`;
/** The system takes the card, and a moment later gives it back. Null if this browser cannot pretend it. */
const takeAndGiveBack = `(async () => {
  const wait = (time) => new Promise((resolve) => setTimeout(resolve, time));
  const switches = window.card.getExtension('WEBGL_lose_context');
  if (!switches) return null;
  const back = new Promise((resolve) =>
    window.card.canvas.addEventListener('webglcontextrestored', resolve, { once: true }));
  switches.loseContext();
  await wait(600);
  switches.restoreContext();
  await back;
  await wait(1500);
  return !window.card.isContextLost();
})()`;

test.describe('the map', () => {
  test.beforeEach(async ({ page }) => {
    test.slow();
    await comesBack(page);
  });

  test('every shader is right for this browser (DEV-03)', async ({ page }) => {
    await page.addInitScript(noteShaders);
    // At sunset there are the sun, its road, lamps and windows
    await page.goto('/es/world?moment=sunset&weather=clear');
    await isComplete(page);
    const { count, wrong } = await page.evaluate<{ count: number; wrong: string[] }>(readShaders);
    expect(count).toBeGreaterThan(10);
    expect(wrong).toEqual([]);
  });

  test('without a graphics card, everything is there in words (WEB-14)', async ({ page }) => {
    await page.addInitScript(withoutCard);
    await page.goto('/es/world');
    await expect(map(page)).toHaveAttribute('data-state', 'failed');
    await expect(page.getByText('El mapa en 3D no se ha podido abrir')).toBeVisible();
    await page.goto('/es/world/horreo');
    await expect(page.getByRole('heading', { name: 'El hórreo' })).toBeVisible();
  });

  test('a phone that takes its card back gets the map again (DEV-03)', async ({ page }) => {
    await page.addInitScript(keepCard);
    const thrown: string[] = [];
    page.on('pageerror', ({ message }) => thrown.push(message));
    await page.goto('/es/world/horreo');
    await isComplete(page);
    const isBack = await page.evaluate<boolean | null>(takeAndGiveBack);
    test.skip(isBack === null, 'This browser has no way of taking it back');
    expect(isBack).toBe(true);
    expect(thrown).toEqual([]);
    await expect(page.getByRole('heading', { name: 'El hórreo' })).toBeVisible();
  });

  test('a town that never arrives is a gap, and not a broken map', async ({ page }) => {
    const thrown: string[] = [];
    page.on('pageerror', ({ message }) => thrown.push(message));
    await page.route(/\/world\/(?:vigo|santiago|lamps|shore|rock)\./, (route) => route.abort());
    await page.goto('/es/world');
    await isComplete(page);
    expect(thrown).toEqual([]);
  });

  test('the network goes away in the middle, and what is there stays there', async ({
    page,
    context,
  }) => {
    await page.goto('/es/world');
    await isComplete(page);
    await context.setOffline(true);
    // Everything that Jen needs to look for something is already here
    await askJen(page, '¿qué es un hórreo?');
    await page.getByRole('dialog').getByRole('link', { name: 'El hórreo' }).first().click();
    await expect(page).toHaveURL(/\/es\/world\/horreo$/);
    await expect(page.getByRole('heading', { name: 'El hórreo' })).toBeVisible();
    await context.setOffline(false);
  });
});

test('who loses the network while the map comes finds it when it is back (PRF-18)', async ({
  page,
  context,
}) => {
  test.slow();
  await comesBack(page);
  // The ground is what there is no map without
  let isLost = false;
  await page.route(/\/world\/far\/ground\.glb/, async (route) => {
    if (isLost) await route.continue();
    else {
      isLost = true;
      // Once the page is alive: without its own code there is nobody to insist
      await page.locator('[data-live="true"]').waitFor({ state: 'attached' });
      await context.setOffline(true);
      await route.abort('internetdisconnected');
    }
  });
  await page.goto('/es/world');
  await expect(page.getByText('Sin conexión')).toBeAttached();
  await context.setOffline(false);
  await isComplete(page);
});

test.describe('on a slow network and a weak computer', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chrome can pretend to be slow');

  const networks = [
    { name: '3G', down: 1.6, up: 0.75, late: 150, readsIn: 6000 },
    { name: 'a lift', down: 0.4, up: 0.2, late: 400, readsIn: 16_000 },
  ] as const;
  for (const { name, down, up, late, readsIn } of networks) {
    test(`one can read on ${name} before anything else arrives (PRF-02)`, async ({ page }) => {
      test.slow();
      const devtools = await page.context().newCDPSession(page);
      await devtools.send('Network.enable');
      await devtools.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: late,
        downloadThroughput: (down * 1e6) / 8,
        uploadThroughput: (up * 1e6) / 8,
      });
      const since = Date.now();
      await page.goto('/es/writing/how-this-site-was-made', { waitUntil: 'commit' });
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: readsIn });
      await expect(page.getByText('Yo quería un blog.')).toBeVisible();
      expect(Date.now() - since).toBeLessThan(readsIn);
    });
  }

  test('on 3G the map opens before all of it is here (PRF-02)', async ({ page }) => {
    test.setTimeout(150_000);
    await comesBack(page);
    const devtools = await page.context().newCDPSession(page);
    await devtools.send('Network.enable');
    await devtools.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 100,
      downloadThroughput: 3e6 / 8,
      uploadThroughput: 1e6 / 8,
    });
    await page.goto('/es/world/horreo', { waitUntil: 'commit' });
    await expect(page.getByRole('heading', { name: 'El hórreo' })).toBeVisible({ timeout: 15_000 });
    await expect(map(page)).toHaveAttribute('data-state', 'ready', { timeout: 100_000 });
  });

  test('a computer six times slower answers all the same (PRF-01)', async ({ page }) => {
    test.setTimeout(150_000);
    await comesBack(page);
    const devtools = await page.context().newCDPSession(page);
    await devtools.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    await page.goto('/es');
    await askJen(page, '¿dónde estudió?');
    await expect(page.getByRole('dialog').getByRole('link').first()).toBeVisible({
      timeout: 30_000,
    });
    await page.goto('/es/world/horreo');
    await isComplete(page);
    await page.getByRole('button', { name: 'Recoger la ficha' }).click();
    await expect(page.getByRole('button', { name: 'Abrir la ficha' })).toBeVisible();
  });
});

test.describe('something that nobody has seen yet', () => {
  test('an error of the page is told, with a way out (DEV-04)', async ({ page }) => {
    // A browser that says that it has something, and does not
    await page.addInitScript(() => {
      Object.defineProperty(window, 'toolManager', {
        get() {
          throw new Error('Not today');
        },
      });
    });
    await page.goto('/es/about');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute(
      'href',
      '/es',
    );
  });
});
