import { surfaceWith } from '@bpaz/contracts';
import { expect, type Page, test } from '@playwright/test';

import { answerWith, askJen, openJen } from './ask-jen.ts';
import { comesBack, openTheCard } from './known-visitor.ts';

/** What a page asks for that is only of the map. */
function mapFilesOf(page: Page): readonly string[] {
  const files: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (/^\/world\/|\/run-world/.test(pathname)) files.push(pathname);
  });
  return files;
}

declare global {
  // eslint-disable-next-line no-var -- it is how a global is declared
  var oneOverTheOther: string[];
}

test('reading never runs the 3D, that travels when the page is quiet (PRF-03, PRF-16)', async ({
  page,
}) => {
  const files = mapFilesOf(page);
  await page.goto('/es/writing');
  await page.waitForLoadState('networkidle');
  expect(files).toEqual([]);
  // The code first, and then the pieces in the order in which the map asks for them
  await expect.poll(() => files.length, { timeout: 20_000 }).toBeGreaterThan(5);
  expect(files[0]).toMatch(/\/run-world/);
  expect(files).toContain('/world/far/ground.glb');
  // Three.js leaves its mark as soon as it runs
  expect(await page.evaluate(() => '__THREE__' in window)).toBe(false);
});

/** How much of the picture of the map is of each colour, from 0 to 1. */
interface Colours {
  /** The yellow of a window that is lit. */
  readonly lit: number;
  readonly white: number;
  /** Of grass. */
  readonly green: number;
}

async function coloursOf(page: Page): Promise<Colours> {
  // Only the map: the cards of the page are white, and one that fades out is still there
  const picture = await page.screenshot({
    style: `body > :not(main), main > :not([data-state]), [data-state] > :not(:has(> canvas)) {
      opacity: 0 !important;
      transition: none !important;
    }`,
  });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const { width, height } = image;
    const pen = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
    pen?.drawImage(image, 0, 0);
    const dots = pen?.getImageData(0, 0, width, height).data ?? new Uint8ClampedArray();
    const seen = { lit: 0, white: 0, green: 0 };
    for (let at = 0; at < dots.length; at += 4) {
      const [red = 0, green = 0, blue = 0] = [dots[at], dots[at + 1], dots[at + 2]];
      if (Math.min(red, green, blue) > 235) seen.white += 1;
      else if (red > 200 && green > 170 && red - blue > 40) seen.lit += 1;
      else if (green > red && green > blue * 1.3) seen.green += 1;
    }
    const all = width * height;
    return { lit: seen.lit / all, white: seen.white / all, green: seen.green / all };
  }, picture.toString('base64'));
}

test('at night the windows are lit and the walls are dark (WLD-23)', async ({ page }) => {
  test.slow();
  await comesBack(page);
  await page.goto('/es/world/vigo?moment=night&weather=clear');
  await expect(page.locator('[data-state=complete]')).toBeAttached({ timeout: 90_000 });
  // They come one after another, once it is dark
  await expect
    .poll(async () => (await coloursOf(page)).lit, { timeout: 30_000 })
    .toBeGreaterThan(0.01);
  // The lights of Christmas and no more. A town that had lost the picture of its windows was a quarter of it
  expect((await coloursOf(page)).white).toBeLessThan(0.01);
});

test('the ground wears its own picture, and not a strip of it again and again (DEV-10)', async ({
  page,
}) => {
  test.slow();
  await comesBack(page);
  await page.goto('/es/world/meadow?moment=midday&weather=clear');
  await expect(page.locator('[data-state=complete]')).toBeAttached({ timeout: 90_000 });
  await expect
    .poll(async () => (await coloursOf(page)).green, { timeout: 30_000 })
    .toBeGreaterThan(0.3);
});

test('whoever has the page open when a new version goes out still gets into the map (OPS-06)', async ({
  page,
}) => {
  test.slow();
  await comesBack(page);
  // The code of the map has another name in the new version, and the one of this page is not there any more
  await page.route('**/run-world-*.js', (route) => route.fulfill({ status: 404 }), { times: 1 });
  await page.goto('/es');
  const comesAgain = page.waitForEvent('load');
  await page
    .getByRole('link', { name: /Entrar en mi mundo|Mi mundo/ })
    .first()
    .click();
  await comesAgain;
  await expect(page).toHaveURL(/\/es\/world$/);
  await expect(page.locator('[data-state="complete"]')).toBeAttached({ timeout: 90_000 });
});

test('whoever saves their data is not brought anything that they have not asked for (PRF-16)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
  });
  const files = mapFilesOf(page);
  await page.goto('/es/writing');
  await page.waitForResponse('**/ahead.json', { timeout: 20_000 });
  await page.waitForTimeout(1500);
  expect(files).toEqual([]);
});

test('the drawing stays alive from one page to another', async ({ page }) => {
  await page.goto('/es');
  const drawing = page.locator('canvas').first();
  await drawing.evaluate((canvas) => {
    canvas.dataset['mark'] = 'same';
  });
  await page.getByRole('link', { name: 'Quién soy', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hola, soy Borja');
  await expect(drawing).toHaveAttribute('data-mark', 'same');
});

test('Jen finds things without any server behind (AST-08)', async ({ page }) => {
  await page.goto('/es');
  await askJen(page, '¿qué es un hórreo?');
  await page.getByRole('dialog').getByRole('link', { name: 'El hórreo' }).click();
  await expect(page).toHaveURL(/\/es\/world\/horreo$/);
});

/** The page can be read, and its code is still travelling. Gives back how to let it come. */
async function seeItBeforeItAnswers(page: Page, address: string): Promise<() => void> {
  const { promise: comes, resolve: letItCome } = Promise.withResolvers<void>();
  await page.unroute('**/assets/*.js');
  await page.route('**/assets/*.js', async (route) => {
    await comes;
    await route.continue();
  });
  await page.goto(address, { waitUntil: 'commit' });
  return letItCome;
}

test('what is done before the page answers is not lost (PRF-21)', async ({ page }, { project }) => {
  await page.route('**/api/**', (route) => route.abort());
  const conversation = page.getByRole('dialog', { name: 'Jen, la urraca' });
  const letJenCome = await seeItBeforeItAnswers(page, '/es/about');
  await page.getByRole('button', { name: 'Jen, la urraca' }).click();
  letJenCome();
  await expect(conversation).toBeVisible();
  // On a phone the field is inside of her window
  if (['phone', 'iphone'].includes(project.name)) return;
  const letItCome = await seeItBeforeItAnswers(page, '/es/about');
  await page.getByRole('textbox', { name: 'Pregúntale a Jen' }).fill('¿Dónde estudió Borja?');
  await page.keyboard.press('Enter');
  letItCome();
  await expect(conversation.getByText('¿Dónde estudió Borja?')).toBeVisible();
  await expect(page).toHaveURL(/\/es\/about$/);
});

test('Jen follows a plain order without asking any server (AST-04)', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.goto('/es');
  await askJen(page, 'llévame al hórreo');
  // She offers it, and nobody goes into the map without pressing
  const conversation = page.getByRole('dialog', { name: 'Jen, la urraca' });
  await expect(conversation.getByText('Ahí lo tienes: El hórreo. Pulsa y te llevo.')).toBeVisible();
  await expect(page).toHaveURL(/\/es$/);
  await conversation.getByRole('button', { name: 'El hórreo En el mapa' }).click();
  await expect(page).toHaveURL(/\/es\/world\/horreo$/);
  // Her window goes, and it takes a moment
  await expect(conversation).toBeHidden();
  // Whoever is already there is taken at once
  await askJen(page, 'llévame a Vigo');
  await expect(page).toHaveURL(/\/es\/world\/vigo$/);
});

test('what Jen thinks of is a button, and not a trip (AST-04)', async ({ page }) => {
  await answerWith(page, {
    text: 'Estudió en Vigo, en la escuela de Teleco.',
    citations: [],
    action: { type: 'go-to-place', place: 'teleco' },
  });
  await page.goto('/es/about');
  await askJen(page, '¿qué se le daba bien de pequeño?');
  const offer = page.getByRole('dialog').getByRole('button', { name: /En el mapa$/ });
  await expect(offer).toBeVisible();
  await expect(page).toHaveURL(/\/es\/about$/);
  await offer.click();
  await expect(page).toHaveURL(/\/es\/world\/teleco$/);
});

test('Jen suggests what to ask on each page, and Escape closes her (AST-12)', async ({ page }) => {
  await page.goto('/es/about');
  const conversation = await openJen(page);
  await conversation.getByRole('button', { name: '¿Quién es Borja?' }).click();
  await expect(conversation.getByRole('link', { name: 'Plexus Tech' }).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(conversation).toBeHidden();
});

test('the theme is remembered', async ({ page }) => {
  await page.goto('/en');
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('one sign says that the map is coming, and never over a text (PRF-08)', async ({ page }) => {
  // The network never brings the first piece
  await page.route('**/world/ground.glb*', () => {});
  const coming = page.getByText(/^Montando mi mundo/).filter({ visible: true });
  await page.goto('/es/world');
  await expect(coming).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Mi mundo' })).toBeHidden();

  // Who comes for a place reads it meanwhile
  await page.goto('/es/world/horreo');
  await expect(coming).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'El hórreo' })).toBeVisible();
  // The whole of it, with its edge, and not only its words
  const sign = page.locator('main [data-over="false"]');
  await expect
    .poll(async () => {
      const [own, card] = await Promise.all([
        sign.boundingBox(),
        page.locator('aside').boundingBox(),
      ]);
      if (!own || !card) return 'not there';
      const isBeside = own.x + own.width <= card.x || card.x + card.width <= own.x;
      return isBeside || own.y + own.height <= card.y - 5 ? 'apart' : 'over the card';
    })
    .toBe('apart');
});

test('the sign and the card are never one over the other, not even while the sign goes (PRF-08)', async ({
  page,
}) => {
  test.slow();
  await comesBack(page);
  // Each picture that is drawn is looked at: it lasted less than what it takes to ask
  await page.addInitScript(() => {
    globalThis.oneOverTheOther = [];
    const look = (): void => {
      requestAnimationFrame(look);
      const sign = document.querySelector('main :is([data-over="true"], [data-over="false"])');
      const card = document.querySelector('main aside');
      if (!sign || !card) return;
      const areSeen = [sign, card].every((one) => {
        const { visibility, opacity } = getComputedStyle(one);
        return visibility !== 'hidden' && Number(opacity) > 0.05;
      });
      const [a, b] = [sign.getBoundingClientRect(), card.getBoundingClientRect()];
      const isOver = a.bottom > b.top && a.top < b.bottom && a.right > b.left && a.left < b.right;
      if (areSeen && isOver) globalThis.oneOverTheOther.push(`${a.bottom} and ${b.top}`);
    };
    look();
  });
  const faults = () => page.evaluate(() => globalThis.oneOverTheOther);
  const isThere = page.locator('[data-state="complete"]');

  // Who opens the address of something has the card from the beginning
  await page.goto('/es/world?open=buoys');
  await expect(isThere).toBeAttached({ timeout: 90_000 });
  await expect(page.locator('main aside')).toBeVisible();
  expect(await faults()).toEqual([]);

  // Who comes from a page has it when there is a map
  await page.goto('/es/writing');
  await page.locator('a[href^="/es/world"]').filter({ visible: true }).last().click();
  await expect(isThere).toBeAttached({ timeout: 90_000 });
  await expect(page.locator('main aside')).toBeVisible();
  expect(await faults()).toEqual([]);
});

test('five agents build the map the first time, and only then (TRN-04, TRN-08)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'In a hand it is always built');
  test.slow();
  const stage = page.locator('html');
  await page.goto('/es');
  await page.getByRole('link', { name: 'Entrar en mi mundo' }).first().click();
  await expect(stage).toHaveAttribute('data-entrance', 'playing');
  await page.keyboard.press('Escape');
  await expect(stage).not.toHaveAttribute('data-entrance', { timeout: 90_000 });
  // Whoever does not wait for them finds a sign until there is a map
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mi mundo', { timeout: 90_000 });

  // Afterwards the drawing waits with a sign, and the card comes in with the map
  await page.goto('/es');
  await page.getByRole('link', { name: 'Entrar en mi mundo' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mi mundo', { timeout: 90_000 });
  await expect(stage).not.toHaveAttribute('data-entrance');
});

test('in a hand the map is already built, also the first time, and nobody offers to build it (TRN-10)', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'On a computer five agents build it');
  test.slow();
  const stage = page.locator('html');
  await page.goto('/es');
  // Whatever happens on the way: it could be there for a moment and go
  await page.evaluate(() => {
    const { documentElement: html } = document;
    new MutationObserver(() => {
      if (html.dataset['entrance']) html.dataset['wasBuilt'] = 'yes';
    }).observe(html, { attributeFilter: ['data-entrance'] });
  });
  await page.getByRole('link', { name: 'Entrar en mi mundo' }).first().click();
  await expect(page.locator('[data-state="complete"]')).toBeAttached({ timeout: 90_000 });
  await expect(stage).not.toHaveAttribute('data-was-built');
  await openTheCard(page);
  // Once somebody has been offered the visit, the card has the ways to begin, and that one is not among them
  const onTheirOwn = page.getByRole('button', { name: 'A mi aire' });
  await onTheirOwn.click();
  // And on a phone the card steps aside at the same time, because what they want is the map. It is one touch away
  await expect(onTheirOwn).toHaveCount(0);
  await openTheCard(page);
  await expect(page.getByRole('link', { name: 'Lo que esconde el mapa' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ver cómo se construye' })).toBeHidden();
});

test('whoever asks for less movement finds the map already built', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/es/world');
  await expect(page.locator('[data-state="ready"], [data-state="complete"]')).toBeAttached({
    timeout: 90_000,
  });
  await expect(page.locator('html')).not.toHaveAttribute('data-entrance');
  // The sign went when its animation ended, and for them there are none: it stayed over the map for ever
  await expect(page.locator(':is([data-over="true"], [data-over="false"])')).toHaveCount(0);
});

test('the world opens, and each place has its address (NAV-08)', async ({ page, browserName }) => {
  test.slow();
  await comesBack(page);
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  await page.goto('/es/world');
  await expect(page.locator('[data-state="complete"]')).toBeAttached({ timeout: 90_000 });
  await openTheCard(page);
  await page.locator('summary', { hasText: 'Los sitios del mapa' }).click();
  await page
    .getByRole('navigation', { name: 'Los sitios del mapa' })
    .getByRole('link', { name: 'Vigo', exact: true })
    .click();
  await expect(page).toHaveURL(/\/es\/world\/vigo$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vigo');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mi mundo');
  expect(problems, browserName).toEqual([]);
});

test('the last button of the bar changes side and keeps what was being seen (NAV-15)', async ({
  page,
}) => {
  test.slow();
  await comesBack(page);
  await page.goto('/es/about');
  await page.getByRole('link', { name: /Entrar en mi mundo|Mi mundo/ }).click();
  await expect(page).toHaveURL(/\/es\/world\/borja$/);
  await page.getByRole('link', { name: /Volver a la web|La web/ }).click();
  await expect(page).toHaveURL(/\/es\/about$/);
});

test('the sections of the bar stay on the side where one is (NAV-17)', async ({ page }) => {
  test.slow();
  await comesBack(page);
  await page.goto('/es/world/vigo');
  const bar = page.getByRole('navigation', { name: 'Principal' });
  async function goes(section: string, address: RegExp): Promise<void> {
    const link = bar.getByRole('link', { name: section, exact: true });
    await link.click();
    await expect(page).toHaveURL(address);
    await expect(link).toHaveAttribute('aria-current', 'page');
  }
  await goes('Escritos', /\/es\/world\?open=buoys$/);
  await goes('Quién soy', /\/es\/world\/borja$/);
  await goes('Inicio', /\/es\/world$/);
  await page.goto('/es/writing');
  await goes('Quién soy', /\/es\/about$/);
});

// Apart from the one above: with no graphics card, each thing that moves the map takes seconds
test('the map is steered by hand, and so is its sky', async ({ page }) => {
  test.slow();
  await comesBack(page);
  const from = Math.floor(Date.now() / 3_600_000) * 3600;
  await page.route('**/forecast.json', (route) =>
    route.fulfill({ json: { from, hours: ['storm', 'storm', 'storm'] } }),
  );
  await page.goto('/es/world');
  await expect(page.locator('[data-state="complete"]')).toBeAttached({ timeout: 90_000 });
  const clock = page.getByRole('button', { name: /^Son las \d\d:\d\d en el mapa/ });

  await test.step('the card folds and leaves the map alone', async () => {
    await openTheCard(page);
    await page.getByRole('button', { name: 'Recoger la ficha' }).click();
    await expect(page.getByRole('button', { name: 'Abrir la ficha' })).toBeVisible();
  });
  await test.step('the compass says where it looks, and turns (NAV-07)', async () => {
    const compass = page.getByRole('button', { name: /^Brújula\. Miras al/ });
    await compass.focus();
    await compass.press('Enter');
    await expect(compass).toHaveAccessibleName(/al norte\. Pulsa/);
    // Six presses of fifteen degrees, one after another
    // eslint-disable-next-line no-await-in-loop
    for (let turns = 0; turns < 6; turns++) await page.keyboard.press('ArrowLeft');
    await expect(compass).toHaveAccessibleName(/al oeste/);
  });
  await test.step('the general view is always one press away (NAV-05)', async () => {
    await page.getByRole('button', { name: 'Vista general' }).click();
    await expect(page.getByRole('button', { name: 'Vista general' })).toBeHidden();
  });
  await test.step('its sky is the one of Santiago, and it says who tells it (LIF-19)', async () => {
    await expect(clock).toHaveAccessibleName(/Temporal$/);
    await clock.click();
    await expect(page.getByRole('link', { name: /Open-Meteo/ })).toBeVisible();
  });
  await test.step('the sky can be changed, and goes back to the one of now (LIF-01)', async () => {
    await page.getByRole('button', { name: 'Lluvia', exact: true }).click();
    await expect(clock).toHaveAccessibleName(/Lluvia$/);
    await expect(page.getByRole('link', { name: /Open-Meteo/ })).toBeHidden();
    await page.getByRole('button', { name: 'Volver a ahora' }).click();
    await expect(page.getByRole('button', { name: 'Volver a ahora' })).toBeHidden();
    await expect(clock).toHaveAccessibleName(/Temporal$/);
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/es\/world$/);
  });
});

test('the map has its sound on, and whoever turns it off is not asked again (SND-02)', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // What is tried is the switch. Without a graphics card, the map would leave no time for it
  await page.route(/\/world\/.*\.glb/, (route) => route.abort());
  // As who comes for the first time: the other journeys go in silence
  await page.goto('/es');
  await page.evaluate(() => {
    localStorage.removeItem('sound');
  });
  await page.goto('/es/world');
  const turnOff = page.getByRole('button', { name: 'Quitar el sonido' });
  const turnOn = page.getByRole('button', { name: 'Poner el sonido' });
  await expect(async () => {
    // The page may not be awake at the first press, and the second one must not undo it
    if (await turnOff.isVisible()) await turnOff.click({ timeout: 5000 });
    await expect(turnOn).toBeVisible({ timeout: 5000 });
  }).toPass();
  await page.reload();
  await expect(turnOn).toBeVisible();
  await turnOn.click();
  await expect(turnOff).toBeVisible();
  await page.reload();
  await expect(turnOff).toBeVisible();
});

test('the map keeps secrets: Jen tells them, and a notebook remembers them (LIF-06)', async ({
  page,
  isMobile,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/es/world?secret=letters&moment=midday&weather=clear');
  await expect(page.locator('[data-state="complete"]')).toBeAttached({ timeout: 60_000 });
  await expect(page.getByText('Cuaderno de secretos')).toHaveCount(0);
  // The J, in the middle of what is seen. Where that is depends on the shape of the screen, and not on
  // the finger: a tablet lying down is seen as a computer
  const { width, height } = page.viewportSize() ?? { width: 1280, height: 720 };
  const [x, y] = height > width ? [width * 0.47, height * 0.3] : [width * 0.355, height * 0.44];
  await (isMobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  const said = page.getByText(/Secreto\s1\sde\s\d+\./);
  await expect(said).toBeVisible();
  if (width <= 760) {
    // The card of a secret is short, and what she says is right over it and not where a long one would end (AST-25)
    await expect
      .poll(async () => {
        const [words, card] = await Promise.all([
          said.boundingBox(),
          page.locator('aside').boundingBox(),
        ]);
        return words && card ? Math.round(card.y - words.y - words.height) : null;
      })
      .toBe(6);
  }
  await page.getByRole('link', { name: 'Vista general' }).click();
  await openTheCard(page);
  await page.getByText('Cuaderno de secretos').click();
  await expect(page.getByRole('button', { name: 'Las letras' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Secreto 2, sin encontrar' })).toBeVisible();
  await page.reload();
  await expect(page.locator('summary', { hasText: 'Cuaderno de secretos' })).toContainText('1 de');
});

test('an old code, typed on the map, is a secret too (LIF-06)', async ({ page }) => {
  test.slow();
  await comesBack(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/es/world');
  await expect(page.locator('[data-state="complete"]')).toBeAttached({ timeout: 60_000 });
  const oldCode =
    'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a';
  // One after another: that is what a code is
  // eslint-disable-next-line no-await-in-loop
  for (const key of oldCode.split(' ')) await page.keyboard.press(key);
  await expect(page.getByText(/^\+30 vidas/)).toBeVisible();
  await expect(page.locator('summary', { hasText: 'Cuaderno de secretos' })).toContainText('1 de');
});

test('each place leaves its stamp on the credential, and stays there', async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/es/world/santiago');
  await expect(page.locator('[data-state="complete"]')).toBeAttached({ timeout: 60_000 });
  await expect(page.getByRole('img', { name: 'Sello: Santiago' })).toBeVisible();
  await page.getByRole('link', { name: 'Vista general' }).click();
  await page.locator('summary', { hasText: /La credencial\s*1 de/ }).click();
  await page.getByRole('link', { name: 'Sello: Santiago' }).click();
  await expect(page).toHaveURL(/\/es\/world\/santiago$/);
  await page.goto('/gl/world');
  // With no graphics card the page does not answer while the map gets ready
  await expect(page.locator('summary', { hasText: 'A credencial' })).toContainText('1 de', {
    timeout: 60_000,
  });
});

test('a terminal gets the profile and a browser its language (WEB-16)', async ({ request }) => {
  const terminal = await request.get('/', { headers: { 'user-agent': 'curl/8.7.1' } });
  expect(await terminal.json()).toMatchObject({ url: 'https://bpaz.dev' });
  const browser = await request.get('/', { headers: { 'accept-language': 'gl-ES,es;q=0.8' } });
  expect(browser.url()).toMatch(/\/gl$/);
});

test('nobody else can run code here or put the site in a frame', async ({ request }) => {
  const policy = (await request.get('/es')).headers()['content-security-policy'];
  expect(policy).toContain("default-src 'self'");
  expect(policy).toContain("frame-ancestors 'none'");
});

test('the server sends the pages written when building, it does not draw them again', async ({
  request,
}) => {
  // A page drawn on the spot goes out in pieces, so nobody knows its length beforehand
  const page = await request.get('/es/about');
  expect(Number(page.headers()['content-length'])).toBeGreaterThan(5000);
});

test('the pieces of the world travel compressed', async ({ request }) => {
  const piece = await request.get('/world/ground.glb', { headers: { 'accept-encoding': 'br' } });
  expect(piece.headers()['content-encoding']).toBe('br');
});

test('a piece that does not arrive leaves a gap, not a broken world', async ({ page }) => {
  test.slow();
  await page.route('**/world/vigo.glb', (route) => route.abort());
  await page.goto('/es/world');
  await expect(page.locator('[data-state="complete"]')).toBeAttached({ timeout: 90_000 });
});

test('the note that Jen leaves on the map goes away when her window opens (AST-04)', async ({
  page,
}) => {
  // While the map is being built the bar is not there, and that is another journey
  await comesBack(page);
  await answerWith(page, {
    // With so much to read it does not go away by itself in the meantime
    text: 'Mira cómo llueve. '.repeat(40).trim(),
    citations: [],
    // Nobody goes anywhere, so she does it at once
    action: { type: 'set-sky', moment: null, weather: 'rain' },
  });
  await page.goto('/es/world');
  await askJen(page, 'hoy echo de menos el tiempo de casa');
  await expect(page).toHaveURL(/weather=rain/);
  const note = page.getByRole('status').filter({ hasText: 'Mira cómo llueve.' });
  await expect(note).toBeVisible();
  // Her window takes a moment to go
  await expect(page.getByRole('dialog', { name: 'Jen, la urraca' })).toBeHidden();
  await openJen(page);
  await expect(note).toHaveCount(0);
});

test('her window closes on the way into the world, so nothing is in front of it (AST-21)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'On a phone her window covers the way in');
  await page.goto('/es/about');
  const conversation = await openJen(page);
  await page.getByRole('link', { name: 'Entrar en mi mundo' }).click();
  await expect(conversation).toBeHidden();
  await expect(page).toHaveURL(/\/es\/world/);
});

test('the conversation goes down with what Jen writes, unless somebody goes up to read (AST-19)', async ({
  page,
}) => {
  await answerWith(page, {
    text: 'En el faro hay mucho que contar, y hoy tengo el día hablador. '.repeat(45).trim(),
    citations: [],
  });
  await page.goto('/es/about');
  await askJen(page, 'cuéntame algo largo de su manera de trabajar');
  const talk = page.getByRole('log').locator('xpath=ancestor::*[contains(@class, "talk")]');
  const left = () => talk.evaluate((box) => box.scrollHeight - box.clientHeight - box.scrollTop);
  const gone = () => talk.evaluate((box) => box.scrollTop);
  await expect.poll(gone).toBeGreaterThan(120);
  await expect.poll(left).toBeLessThan(60);
  // Somebody wants to read the beginning again, while she goes on
  await talk.evaluate((box) => {
    box.scrollTop = 0;
  });
  await page.waitForTimeout(700);
  expect(await gone()).toBeLessThan(5);
});

test('while she looks, Jen says what she is doing, and then answers (AST-18)', async ({ page }) => {
  const { promise: isReady, resolve: answer } = Promise.withResolvers<void>();
  await answerWith(page, { text: 'En Gradiant.', citations: [] }, isReady);
  await page.goto('/es');
  await askJen(page, '¿qué hizo en su primer trabajo?');
  const conversation = page.getByRole('dialog', { name: 'Jen, la urraca' });
  // Any of them: it is chance who says which
  const phrase = conversation.getByRole('log').getByText(/…$/);
  await expect(phrase).not.toHaveCount(0);
  answer();
  await expect(conversation.getByText('En Gradiant.')).toBeVisible();
  await expect(phrase).toHaveCount(0);
});

test('Jen remembers what was said, and it goes with the next question (AST-13)', async ({
  page,
}) => {
  const asked = await answerWith(page, {
    text: 'En Gradiant.',
    citations: [],
    next: ['¿Y luego?'],
  });
  await page.goto('/es');
  await askJen(page, '¿qué hizo en su primer trabajo?');
  await page.getByRole('dialog').getByRole('button', { name: '¿Y luego?' }).click();
  await expect.poll(() => asked.length).toBe(2);
  expect(asked[1]?.postDataJSON()).toMatchObject({
    messages: [
      { role: 'user', content: '¿qué hizo en su primer trabajo?' },
      { role: 'assistant', content: 'En Gradiant.' },
      { role: 'user', content: '¿Y luego?' },
    ],
    context: [
      { description: 'locale', value: 'es' },
      { description: 'page', value: '/es' },
    ],
  });
});

test('Jen draws a tour, and the visitor follows it (AST-06, NAV-12)', async ({ page }) => {
  // It goes round the map, and with no graphics card that alone takes half a minute
  test.slow();
  await answerWith(page, {
    text: 'De Vigo a Santiago.',
    citations: [],
    surface: surfaceWith('one', {
      component: 'Tour',
      stops: [
        { place: 'vigo', name: 'Vigo', text: '' },
        { place: 'santiago', name: 'Santiago', text: '' },
      ],
    }),
  });
  await page.goto('/es');
  await askJen(page, 'recomiéndame un paseo por donde trabajó');
  await page.getByRole('button', { name: 'Empezar la ruta 2 paradas' }).click();
  await expect(page).toHaveURL(/\/es\/world\/vigo\?tour=vigo\.santiago$/);
  await page.getByRole('link', { name: 'Siguiente' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Santiago');
  await page.getByRole('link', { name: 'Dejar la ruta' }).click();
  await expect(page).toHaveURL(/\/es\/world\/santiago$/);
});

test('the guided visit is offered once, goes round the map and has an end (NAV-13)', async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const title = page.getByRole('heading', { level: 1 });
  await page.goto('/es/world');
  // It comes with the map, and without a graphics card that takes a while. The card is not what is waited for: it is also in
  // the page before the map begins. Both ways are in sight, and on a phone nothing has to be moved to choose
  await expect(page.getByRole('link', { name: 'Empezar la visita' })).toBeInViewport({
    ratio: 1,
    timeout: 60_000,
  });
  await expect(page.getByRole('button', { name: 'A mi aire' })).toBeInViewport({
    ratio: 1,
  });
  await page.getByRole('link', { name: 'Empezar la visita' }).click();
  await expect(page).toHaveURL(/\/es\/world\/frades\?tour=guided$/);
  await expect(page.getByText('De aquí soy, 1 de 7')).toBeVisible();

  await test.step('from one chapter to another, without going through everything', async () => {
    await page.getByRole('link', { name: 'Ir a «Para perderse»' }).click();
    await expect(title).toHaveText('El castro');
  });
  await test.step('to the last stop, and there it ends', async () => {
    for (const stop of ['El furancho', 'La antena', 'La verbena', 'A Coruña']) {
      // eslint-disable-next-line no-await-in-loop
      await page.getByRole('link', { name: 'Siguiente' }).click();
      // eslint-disable-next-line no-await-in-loop
      await expect(title).toHaveText(stop);
    }
    await page.getByRole('link', { name: 'Terminar' }).click();
    await expect(title).toHaveText('Y ahora, a tu aire');
  });
  await test.step('after it, the map is as always, with a button to start again', async () => {
    await page.getByRole('link', { name: 'Explorar el mapa' }).click();
    await expect(page).toHaveURL(/\/es\/world$/);
    await openTheCard(page);
    await expect(page.getByRole('link', { name: 'Visita guiada, en 17 paradas' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Empezar la visita' })).toHaveCount(0);
  });
});

test('a parchment tells what the map hides, and takes there (LIF-07)', async ({ page }) => {
  test.slow();
  await comesBack(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/es/world');
  // The card folds when the page wakes up, and not before: without its code there is only a text
  await expect(page.locator('[data-state="complete"]')).toBeAttached({ timeout: 60_000 });
  await openTheCard(page);
  await page.getByRole('link', { name: 'Lo que esconde el mapa' }).click();
  const parchment = page.getByRole('dialog', { name: 'Lo que esconde el mapa' });
  await expect(parchment.getByText('Si el mar hierve delante del faro')).toBeVisible();

  await test.step('the answer is on the back of each riddle', async () => {
    await expect(parchment.getByText(/^Delante del faro\./)).toBeHidden();
    await parchment
      .getByRole('listitem')
      .filter({ hasText: 'hierve' })
      .getByText('¿Dónde está?')
      .click();
    await expect(parchment.getByText(/^Delante del faro\./)).toBeVisible();
  });
  await test.step('it takes there, and one can come back', async () => {
    await parchment.getByRole('link', { name: 'Llévame' }).filter({ visible: true }).click();
    await expect(page).toHaveURL(/\/es\/world\?secret=octopus$/);
    await expect(parchment).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('El pulpo');
    await page.getByRole('link', { name: 'Volver al pergamino' }).click();
    await expect(parchment).toBeVisible();
  });
  await test.step('Escape rolls it up', async () => {
    await page.keyboard.press('Escape');
    await expect(parchment).toBeHidden();
    await expect(page).toHaveURL(/\/es\/world$/);
  });
});

test('every page is also Markdown, for whoever asks (AGT-01)', async ({ request }) => {
  const page = await request.get('/es/about');
  expect(page.headers()['link']).toContain('</es/about.md>; rel="alternate"');
  const byAddress = await request.get('/es/about.md');
  const byHeader = await request.get('/es/about', { headers: { accept: 'text/markdown' } });
  expect(await byAddress.text()).toMatch(/^# Hola, soy Borja/);
  expect(await byHeader.text()).toBe(await byAddress.text());
  expect(await (await request.get('/llms.txt')).text()).toContain('/en/about.md');
});

test('changing language stays on the same page (WEB-18)', async ({ page }) => {
  await page.goto('/gl/about');
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/about$/);
  await page.goto('/es/world/vigo');
  await page.getByRole('link', { name: 'Galego' }).click();
  await expect(page).toHaveURL(/\/gl\/world\/vigo$/);
});

test('the first view says what he does and where he works (WEB-17)', async ({ page }) => {
  await page.goto('/en');
  const trade = page.getByText('Software Architect & AI Builder at Inditex').first();
  await expect(trade).toBeInViewport({ ratio: 1 });
});

test('on a phone the map goes with the finger, and comes closer with two (NAV-14)', async ({
  page,
}, { project }) => {
  test.skip(project.name !== 'phone', 'Only there are there fingers');
  test.slow();
  await comesBack(page);
  await page.goto('/es/world');
  await expect(page.locator('[data-state="complete"]')).toBeAttached({ timeout: 90_000 });
  const fingers = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: [number, number][]) =>
    fingers.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
  // Where the camera is on the small map, and how close
  const sight = page.locator('[data-part="sight"]');
  const zoom = page.getByRole('slider', { name: 'Zoom' });
  const heightOnDial = async () =>
    Number(/ (-?[\d.]+)\)/.exec((await sight.getAttribute('transform')) ?? '')?.[1]);

  // The map begins in the village, where a finger moves a few metres. From above it is half of the country
  await page.getByRole('button', { name: 'Vista general' }).click();
  await expect(page.getByRole('button', { name: 'Vista general' })).toBeHidden();
  let last = Number.NaN;
  const isStill = async () => {
    const [now, was] = [await heightOnDial(), last];
    last = now;
    return now === was;
  };
  await expect.poll(isStill, { intervals: [400] }).toBe(true);
  const before = await heightOnDial();
  await touch('touchStart', [[200, 260]]);
  await touch('touchMove', [[200, 220]]);
  await touch('touchMove', [[200, 180]]);
  await touch('touchMove', [[200, 120]]);
  await touch('touchEnd', []);
  // Up with the finger is south on the map, also while the card is folding
  await expect.poll(heightOnDial).toBeGreaterThan(before + 3);
  await expect(page.getByRole('button', { name: 'Abrir la ficha' })).toBeVisible();

  const far = Number(await zoom.inputValue());
  await touch('touchStart', [
    [170, 300],
    [230, 300],
  ]);
  await touch('touchMove', [
    [140, 300],
    [260, 300],
  ]);
  await touch('touchMove', [
    [90, 300],
    [310, 300],
  ]);
  await touch('touchEnd', []);
  await expect.poll(async () => Number(await zoom.inputValue())).toBeGreaterThan(far);
});

test('the map turns as in any other one: with a key, with the arrows and with two fingers on a trackpad (NAV-21)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'With a finger it is another journey');
  test.slow();
  await comesBack(page);
  await page.goto('/es/world?moment=midday&weather=clear');
  const map = page.locator('canvas[aria-label]');
  await expect(page.locator('[data-state=complete]')).toBeAttached({ timeout: 90_000 });
  // In degrees. The name of the compass only changes from one of its eight points to the next
  const heading = async () => await page.locator('[data-part="land"]').getAttribute('transform');
  /** Something is done, and it looks somewhere else. */
  const turnsWith = async (what: string, act: () => Promise<void>) => {
    await test.step(what, async () => {
      const before = await heading();
      await act();
      await expect.poll(heading).not.toBe(before);
    });
  };
  const box = await map.boundingBox();
  if (!box) throw new Error('There is no map');
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const drag = async (button: 'left' | 'right') => {
    // The world opens like a wave. Until it gets here, what is under the mouse is the page, and not the map
    await map.hover({ position: { x: box.width / 2 - 90, y: box.height / 2 } });
    await page.mouse.down({ button });
    await page.mouse.move(middle.x + 90, middle.y, { steps: 6 });
    await page.mouse.up({ button });
  };
  await turnsWith('the right button', () => drag('right'));
  await turnsWith('Shift while dragging', async () => {
    await page.keyboard.down('Shift');
    await drag('left');
    await page.keyboard.up('Shift');
  });
  await turnsWith('two fingers on a trackpad, with Shift', async () => {
    await page.keyboard.down('Shift');
    for (let step = 0; step < 6; step++) {
      // oxlint-disable-next-line no-await-in-loop -- one after another
      await page.mouse.wheel(50, 0);
    }
    await page.keyboard.up('Shift');
  });
  await turnsWith('the arrows, with Shift', async () => {
    await map.focus();
    await page.keyboard.down('Shift');
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(700);
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.up('Shift');
  });
  await turnsWith('two fingers that turn, as Safari says it', () =>
    map.evaluate((canvas, { x, y }) => {
      const send = (type: string, rotation: number) => {
        const event = new Event(type, { cancelable: true });
        canvas.dispatchEvent(Object.assign(event, { scale: 1, rotation, clientX: x, clientY: y }));
      };
      send('gesturestart', 0);
      send('gesturechange', 70);
      send('gestureend', 70);
    }, middle),
  );
});

test('a secret changes the sky only if it needs to, and leaves it as it was (LIF-12)', async ({
  page,
}) => {
  test.slow();
  await comesBack(page);
  await page.clock.setFixedTime(new Date('2026-06-10T11:00:00Z'));
  await page.goto('/es/world?secret=stone');
  await expect(page.locator('[data-state=complete]')).toBeAttached({ timeout: 90_000 });
  const sky = page.getByRole('button', { name: /en el mapa\./ });
  // By day a stone is seen, whatever the weather
  await expect(sky).toHaveAttribute('aria-label', /^Son las 13:00/);
  const before = (await sky.getAttribute('aria-label')) ?? '';

  await page.getByRole('link', { name: 'Volver al pergamino' }).click();
  const parchment = page.getByRole('dialog', { name: 'Lo que esconde el mapa' });
  const goblin = parchment.getByRole('listitem').filter({ hasText: 'un gorro rojo' });
  await goblin.getByText('¿Dónde está?').click();
  await goblin.getByRole('link', { name: 'Llévame' }).click();
  await expect(sky).toHaveAttribute('aria-label', /^Son las 23:00/);

  await page.getByRole('link', { name: 'Volver al pergamino' }).click();
  await expect(sky).toHaveAttribute('aria-label', before);
});
