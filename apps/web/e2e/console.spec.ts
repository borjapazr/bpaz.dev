import { expect, type Page, test } from '@playwright/test';

import { comesBack } from './known-visitor.ts';

/**
 * What a browser says to whoever works on it, and nobody can do anything about. Firefox tells what it could do quicker, and
 * a machine that draws with a program says that it has to wait for it. Safari looks once, three seconds after a page has
 * loaded, at what was asked for ahead: on a slow machine it is still on its way, and it is used a moment later. If it
 * were never used, Chrome would say so too. And Chrome goes on asking by itself whether a shader is ready after it has been
 * deleted, and then says that it is not there: an empty page that deletes one on its way gets the same.
 */
const isTheirs = (browser: string, text: string): boolean =>
  text.includes('GPU stall due to ReadPixels') ||
  (browser === 'chromium' &&
    text.includes('GL_INVALID_VALUE: glGetProgramiv: Program object expected')) ||
  (browser === 'webkit' && text.includes('was preloaded using link preload but not used')) ||
  (browser === 'firefox' && text.startsWith('[JavaScript Warning:'));

/** Everything that is said in the console from here on. What fails to arrive is said there too. */
function listen(page: Page, browser: string): readonly string[] {
  const said: string[] = [];
  page.on('pageerror', ({ message }) => said.push(`thrown: ${message}`));
  page.on('console', (message) => {
    const [kind, text] = [message.type(), message.text()];
    if ((kind === 'error' || kind === 'warning') && !isTheirs(browser, text))
      said.push(`${kind}: ${text}`);
  });
  return said;
}

const isComplete = async (page: Page) => {
  await expect(page.locator('[data-state]').first()).toHaveAttribute('data-state', 'complete', {
    timeout: 90_000,
  });
};

test.describe('the console', () => {
  test.beforeEach(async ({ page }) => comesBack(page));

  test('nobody says anything while a page is read (DEV-09)', async ({ page, browserName }) => {
    const said = listen(page, browserName);
    for (const path of ['', '/writing', '/about', '/making', '/connect', '/privacy']) {
      // eslint-disable-next-line no-await-in-loop -- one page after another, as somebody who reads
      await page.goto(`/es${path}`);
      // eslint-disable-next-line no-await-in-loop
      await page.locator('[data-live="true"], body').first().waitFor({ state: 'attached' });
    }
    // From one to the next without loading it again
    await page
      .locator('nav a[href="/es/about"]:visible, [data-jen] a[href="/es/about"]:visible')
      .last()
      .click();
    await expect(page).toHaveURL(/\/es\/about$/);
    expect(said).toEqual([]);
  });

  test('nor going into the map, by day and at night, and out of it (DEV-09)', async ({
    page,
    browserName,
  }) => {
    test.slow();
    const said = listen(page, browserName);
    const goOut = page
      .locator('nav a[href="/es"]:visible, [data-jen] a[href="/es"]:visible')
      .last();
    await page.goto('/es/world/vigo?moment=night&weather=storm');
    await isComplete(page);
    // By its link, as anybody. What is seen from near is still on its way, and finds that the visit has ended
    await goOut.click();
    await expect(page).toHaveURL(/\/es$/);
    await page.locator('a[href="/es/world"]:visible').first().click();
    await isComplete(page);
    await goOut.click();
    await expect(page).toHaveURL(/\/es$/);
    await page.waitForTimeout(1500);
    expect(said).toEqual([]);
  });

  test('nor somebody in a hurry, who goes in and out while everything is still arriving (DEV-09)', async ({
    page,
    browserName,
  }) => {
    test.slow();
    const said = listen(page, browserName);
    await page.goto('/es');
    const goIn = page.locator('a[href="/es/world"]:visible').first();
    const goOut = page
      .locator('nav a[href="/es"]:visible, [data-jen] a[href="/es"]:visible')
      .last();
    for (const wait of [0, 150, 500, 1200]) {
      /* eslint-disable no-await-in-loop -- one after another, as whoever does it */
      await goIn.click();
      await expect(page).toHaveURL(/\/es\/world$/);
      await page.waitForTimeout(wait);
      await goOut.click();
      await expect(page).toHaveURL(/\/es$/);
      /* eslint-enable no-await-in-loop */
    }
    await goIn.click();
    await isComplete(page);
    expect(said).toEqual([]);
  });
});
