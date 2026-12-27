import { expect, test } from '@playwright/test';

// The browser has it behind a flag until the trial ends
test.use({ launchOptions: { args: ['--enable-blink-features=WebMCP'] } });
test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chrome has WebMCP');

const names = [
  'ask_jen',
  'change_display',
  'go_to_place',
  'open_page',
  'read_page',
  'search_site',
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
    address: '/es/mundo/horreo',
  });
  expect(await use('search_site', { query: 'hórreo' })).toEqual({
    results: expect.arrayContaining([found]) as unknown,
  });
  expect(await use('read_page', { page: '/es/mundo/horreo' })).toMatchObject({ goOnFrom: null });
  expect(await use('go_to_place', { place: 'atlantis' })).toHaveProperty('error');
  expect(await use('open_page', { page: 'about' })).toEqual({ nowAt: '/es/quien-soy' });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hola, soy Borja');
  await use('change_display', { language: 'gl', theme: 'dark' });
  await expect(page).toHaveURL(/\/gl\/quen-son$/);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
