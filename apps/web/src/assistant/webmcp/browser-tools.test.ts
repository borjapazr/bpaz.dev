import { pageSchema } from '@bpaz/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { type BrowserTool, browserTools, type Site } from './browser-tools.ts';

function setUp() {
  const site = {
    locale: 'es',
    act: vi.fn<Site['act']>(async () => {}),
    ask: vi.fn<Site['ask']>(async () => null),
    open: vi.fn<Site['open']>(async () => {}),
  } satisfies Site;
  const tools = browserTools(() => site);
  const use = async (name: string, input: object = {}) => {
    const tool = tools.find((one) => one.name === name);
    return tool?.run(input, new AbortController().signal);
  };
  return { site, tools, use };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('tools for the agent of the browser (AGT-05)', () => {
  const { tools } = setUp();

  // https://developer.chrome.com/docs/ai/webmcp: more than this is cut or ignored
  it.each(tools.map((tool) => [tool.name, tool] as const))(
    '%s fits in what a browser reads',
    (name: string, { description, input }: BrowserTool) => {
      expect(name.length).toBeLessThanOrEqual(30);
      expect(description.length).toBeLessThanOrEqual(500);
      expect(description).toMatch(/\bUse it\b|\bUse it when\b/);
      const { properties = {} } = z.toJSONSchema(input, { io: 'input' });
      for (const property of Object.values(properties)) {
        expect(JSON.stringify(property)).not.toContain('$ref');
      }
    },
  );

  it.each(['read_page', 'open_page'])('%s names every page that there is', (name) => {
    const { page } = tools.find((tool) => tool.name === name)?.input.shape ?? {};
    const said = page instanceof z.ZodType ? (page.description ?? '') : '';
    for (const one of pageSchema.options) expect(said).toMatch(new RegExp(`\\b${one}\\b`));
    expect(said.length).toBeLessThanOrEqual(150);
  });

  it('reads how other agents connect by its name', async () => {
    const fetched = vi.fn<typeof fetch>(async () => new Response('# Conecta tu asistente'));
    vi.stubGlobal('fetch', fetched);
    expect(await setUp().use('read_page', { page: 'connect' })).toEqual({
      text: '# Conecta tu asistente',
      goOnFrom: null,
    });
    expect(fetched.mock.calls[0]?.[0]).toBe('/es/connect.md');
  });

  it('finds things in the language of the page, with little text', async () => {
    const said = JSON.stringify(
      await setUp().use('search_site', { query: 'inditex trabajo vigo' }),
    );
    expect(said).toContain('/es/');
    expect(said.length).toBeLessThan(1500);
  });

  it('says what to do when it finds nothing or when it is asked badly', async () => {
    const { use } = setUp();
    expect(await use('search_site', { query: 'xyzzy' })).toHaveProperty('error');
    expect(await use('search_site', {})).toHaveProperty('error');
    expect(await use('change_display')).toHaveProperty('error');
    expect(await use('ask_jen', { question: '¿Quién?' })).toHaveProperty('error');
  });

  it('reads a page in parts, and says where to go on', async () => {
    const fetched = vi.fn<typeof fetch>(async () => new Response('a'.repeat(1500)));
    vi.stubGlobal('fetch', fetched);
    const { use } = setUp();
    expect(await use('read_page', { page: 'about' })).toEqual({
      text: 'a'.repeat(1200),
      goOnFrom: 1200,
    });
    expect(fetched.mock.lastCall?.[0]).toBe('/es/about.md');
    expect(await use('read_page', { page: 'about', from: 1200 })).toEqual({
      text: 'a'.repeat(300),
      goOnFrom: null,
    });
  });

  it('opens only what is here, whatever the language of its address', async () => {
    const { site, use } = setUp();
    expect(await use('open_page', { page: 'https://bpaz.dev/en/world/vigo' })).toEqual({
      nowAt: '/en/world/vigo',
    });
    expect(await use('open_page', { page: 'https://example.com/es/hola' })).toHaveProperty('error');
    expect(await use('open_page', { page: 'javascript:alert(1)' })).toHaveProperty('error');
    expect(site.open).toHaveBeenCalledExactlyOnceWith('/en/world/vigo');
  });

  it('brings something out on the map, or says what is missing', async () => {
    vi.stubGlobal('location', { pathname: '/es/world', search: '' });
    const { site, use } = setUp();
    expect(await use('show_on_map', { what: 'secret' })).toHaveProperty('error');
    expect(await use('show_on_map', { what: 'secret', secret: 'atlantis' })).toHaveProperty(
      'error',
    );
    expect(await use('follow_tour', { step: 'next' })).toHaveProperty('error');
    await use('show_on_map', { what: 'secret', secret: 'whale' });
    await use('show_on_map', { what: 'fireworks' });
    await use('move_map', { how: 'from-above' });
    expect(site.act.mock.calls.slice(1)).toEqual([
      [{ type: 'show-secret', secret: 'whale' }],
      [{ type: 'celebrate' }],
      [{ type: 'move-map', how: 'from-above' }],
    ]);
  });

  it('uses the same actions as the buttons', async () => {
    vi.stubGlobal('location', { pathname: '/es/world/vigo', search: '' });
    const { site, use } = setUp();
    await use('go_to_place', { place: 'vigo' });
    await use('change_display', { theme: 'dark', language: 'gl' });
    expect(site.act.mock.calls).toEqual([
      [{ type: 'go-to-place', place: 'vigo' }],
      [{ type: 'set-theme', theme: 'dark' }],
      [{ type: 'set-language', language: 'gl' }],
    ]);
  });
});
