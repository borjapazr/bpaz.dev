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
/** Counts what is drawn on the map, and what of all that is asked of its card is still there. */
const watchCard = `
  window.drawn = 0;
  window.cards = new Set();
  const alive = new Map();
  window.onTheCard = () => Object.fromEntries([...alive].map(([kind, all]) => [kind, all.size]));
  const card = WebGL2RenderingContext.prototype;
  // The drawing of the pages has a card too. The one of the map has a name
  const isOfTheMap = (gl) => gl.canvas.hasAttribute('aria-label');
  for (const name of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']) {
    const draw = card[name];
    card[name] = function (...order) {
      if (isOfTheMap(this)) window.drawn += 1;
      return draw.apply(this, order);
    };
  }
  for (const kind of ['Texture', 'Buffer', 'Renderbuffer', 'Framebuffer', 'VertexArray', 'Program', 'Shader']) {
    const all = new Set();
    alive.set(kind, all);
    const [make, forget] = [card['create' + kind], card['delete' + kind]];
    card['create' + kind] = function (...asked) {
      const one = make.apply(this, asked);
      if (one && isOfTheMap(this)) all.add(one);
      return one;
    };
    card['delete' + kind] = function (one) {
      all.delete(one);
      return forget.call(this, one);
    };
  }
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...asked) {
    const context = getContext.apply(this, asked);
    if (context instanceof WebGL2RenderingContext && isOfTheMap(context)) {
      window.card = context;
      window.cards.add(context);
    }
    return context;
  };`;
/** A phone with no room left: now and then it cannot cut a picture in strips, nor make it smaller. */
const withoutRoom = `
  const make = window.createImageBitmap.bind(window);
  let asked = 0;
  window.refused = 0;
  window.createImageBitmap = (...order) => {
    const isCutOrMadeSmaller = typeof order[1] === 'number' || order[1]?.resizeWidth;
    if (isCutOrMadeSmaller) asked += 1;
    if (!isCutOrMadeSmaller || asked % 3 !== 2) return make(...order);
    window.refused += 1;
    return Promise.reject(new DOMException('There is no room', 'InvalidStateError'));
  };`;
/** The system takes the card away, as a phone does when it needs the room. False if this browser cannot pretend it. */
const takeTheCard = `(() => {
  const switches = window.card.getExtension('WEBGL_lose_context');
  switches?.loseContext();
  return Boolean(switches);
})()`;
/** Where the camera looks, as the compass says it. */
const heading = async (page: Page) =>
  page.locator('fieldset text').first().getAttribute('transform');
/** It is not a photograph: it goes where somebody says, and it is drawn there. */
async function expectToMove(page: Page): Promise<void> {
  const [before, drawn] = [await heading(page), await page.evaluate<number>('window.drawn')];
  await page.locator('canvas[aria-label]').focus();
  await page.keyboard.press('Shift+ArrowLeft', { delay: 600 });
  await expect.poll(() => heading(page)).not.toBe(before);
  // Where there is no graphics card each drawing takes seconds
  await expect
    .poll(() => page.evaluate<number>('window.drawn'), { timeout: 20_000 })
    .toBeGreaterThan(drawn);
}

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
    // It is their first time, and nothing has to be pressed to have what the note says that is there
    await page.getByRole('link', { name: 'El hórreo' }).click();
    await expect(page).toHaveURL(/\/es\/world\/horreo$/);
    await expect(page.getByRole('heading', { name: 'El hórreo' })).toBeVisible();
    await page.goto('/es/world/horreo');
    await expect(page.getByRole('heading', { name: 'El hórreo' })).toBeVisible();
  });

  test('a phone that takes the card away gets the map again, where they were (DEV-08)', async ({
    page,
  }) => {
    await page.addInitScript(watchCard);
    const thrown: string[] = [];
    page.on('pageerror', ({ message }) => thrown.push(message));
    await page.goto('/es/world/horreo');
    await isComplete(page);
    test.skip(!(await page.evaluate<boolean>(takeTheCard)), 'This browser cannot pretend it');
    // The one that has lost it is of no use any more
    await expect(map(page)).not.toHaveAttribute('data-state', 'complete');
    await isComplete(page);
    await expect(page.getByRole('heading', { name: 'El hórreo' })).toBeVisible();
    await expectToMove(page);
    expect(thrown).toEqual([]);
  });

  test('if it goes twice nobody insists, and it comes back when it is asked for (DEV-08)', async ({
    page,
  }) => {
    await page.addInitScript(watchCard);
    await page.goto('/es/world');
    await isComplete(page);
    test.skip(!(await page.evaluate<boolean>(takeTheCard)), 'This browser cannot pretend it');
    await expect(map(page)).not.toHaveAttribute('data-state', 'complete');
    await isComplete(page);
    await page.evaluate(takeTheCard);
    const open = page.getByRole('button', { name: 'Volver a abrirlo' });
    await expect(open).toBeVisible();
    await expect(map(page)).toHaveAttribute('data-state', 'lost');
    await open.click();
    await isComplete(page);
    await expect(open).toBeHidden();
    await expectToMove(page);
  });

  test('going out of the map leaves nothing on the card, and the next one is on the same (PRF-06)', async ({
    page,
  }) => {
    await page.addInitScript(watchCard);
    await page.goto('/es/world');
    await isComplete(page);
    const asked = await page.evaluate<Record<string, number>>('window.onTheCard()');
    expect(asked['Texture']).toBeGreaterThan(20);
    await page
      .locator('nav a[href="/es"]:visible, [data-jen] a[href="/es"]:visible')
      .last()
      .click();
    await expect(page).toHaveURL(/\/es$/);
    // Safari keeps what nobody deletes, also when the card is given back: three visits were a gigabyte
    await expect
      .poll(() => page.evaluate<Record<string, number>>('window.onTheCard()'))
      .toEqual(Object.fromEntries(Object.keys(asked).map((kind) => [kind, 0])));
    // And a new card each time stays with its canvas until it tidies up: fifty megabytes for each visit
    await page.locator('a[href="/es/world"]:visible').first().click();
    await isComplete(page);
    await expectToMove(page);
    expect(await page.evaluate<number>('window.cards.size')).toBe(1);
  });

  test('a phone with no room to open a picture as it should sees the map all the same (DEV-08)', async ({
    page,
  }) => {
    await page.addInitScript(withoutRoom);
    const said: string[] = [];
    page.on('pageerror', ({ message }) => said.push(message));
    page.on('console', (message) => {
      // A town that is missing, or a wall that stays black
      if (/goes on without|is missing/.test(message.text())) said.push(message.text());
    });
    await page.goto('/es/world/santiago');
    await isComplete(page);
    expect(await page.evaluate<number>('window.refused')).toBeGreaterThan(0);
    expect(said).toEqual([]);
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
    // There is something to look at, whole or not: since it weighs less, some days it is all here at once
    await expect(map(page)).toHaveAttribute('data-state', /^(?:ready|complete)$/, {
      timeout: 100_000,
    });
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
