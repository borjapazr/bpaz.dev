import { expect, test } from '@playwright/test';

// The browser has it behind a flag until the trial ends
test.use({
  launchOptions: { args: ['--enable-blink-features=WebMCP', '--enable-features=WebMCP'] },
});
test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chrome has WebMCP');

const names = [
  'ask_jen',
  'change_display',
  'follow_tour',
  'go_to_place',
  'look_at_screen',
  'move_map',
  'open_page',
  'read_page',
  'search_site',
  'show_on_map',
  'start_tour',
];

test('the agent of the browser finds something, reads it and shows it (AGT-05)', async ({
  page,
}) => {
  await page.goto('/es');
  const offered = async () =>
    page.evaluate(async () => (await document.modelContext?.getTools())?.map(({ name }) => name));
  await expect.poll(offered).toEqual(names);

  const use = async (name: string, input: object) =>
    page.evaluate(
      async ([wanted, given]) => {
        const tools = await document.modelContext?.getTools();
        const tool = tools?.find((one) => one.name === wanted);
        const said = tool && (await document.modelContext?.executeTool(tool, given));
        return JSON.parse(said ?? 'null') as unknown;
      },
      [name, input] as const,
    );

  const found: unknown = expect.objectContaining({
    title: 'El hórreo',
    address: '/es/world/horreo',
  });
  expect(await use('search_site', { query: 'hórreo' })).toEqual({
    results: expect.arrayContaining([found]) as unknown,
  });
  expect(await use('read_page', { page: '/es/world/horreo' })).toMatchObject({ goOnFrom: null });
  expect(await use('go_to_place', { place: 'atlantis' })).toHaveProperty('error');
  expect(await use('open_page', { page: 'about' })).toEqual({ nowAt: '/es/about' });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hola, soy Borja');
  expect(await use('look_at_screen', {})).toMatchObject({
    address: '/es/about',
    language: 'es',
    map: null,
  });
  await use('start_tour', { stops: ['vigo', 'santiago'] });
  expect(await use('follow_tour', { step: 'next' })).toEqual({
    nowAt: '/es/world/santiago?tour=vigo.santiago',
  });
  await use('open_page', { page: 'about' });
  await use('change_display', { language: 'gl', theme: 'dark' });
  await expect(page).toHaveURL(/\/gl\/about$/);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('a browser with half of WebMCP has the whole page (AGT-05)', async ({ page }) => {
  // Chrome 159 has the tools and not the way of waiting for them. The page went blank
  await page.addInitScript(`
    delete Object.getPrototypeOf(document.modelContext ?? {}).waitForToolsUntil;
    window.half = document.modelContext && !('waitForToolsUntil' in document.modelContext);`);
  await page.goto('/es');
  expect(await page.evaluate('window.half')).toBe(true);
  await expect(page).toHaveTitle(/Borja Paz/);
  await expect(page.getByRole('link', { name: 'Entrar en mi mundo' }).first()).toBeVisible();
  await expect
    .poll(() => page.evaluate(async () => (await document.modelContext?.getTools())?.length))
    .toBe(names.length);
});

test('and one whose tools fail too (AGT-05)', async ({ page }) => {
  await page.addInitScript(`
    Object.defineProperty(window, 'toolManager', {
      value: {
        registerTool: () => Promise.reject(new Error('Not today')),
        waitForToolsUntil() { throw new Error('Not today either'); },
      },
    });`);
  await page.goto('/es/about');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hola, soy Borja');
});
