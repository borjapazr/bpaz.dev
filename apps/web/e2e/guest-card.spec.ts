import { expect, type Page, test } from '@playwright/test';

/**
 * The card of a place inside the assistant of somebody else. Here the assistant is a page with a frame that does what the
 * specification says: https://github.com/modelcontextprotocol/ext-apps. It needs the whole image, because the card is given
 * by the server of Jen.
 */
test.skip(!process.env['SITE'], 'only the image has the server of Jen');

const version = '2026-07-28';

async function openCard(page: Page, place: string, can: object): Promise<void> {
  await page.goto('/robots.txt');
  await page.evaluate(
    async ({ place: first, can: capabilities, version: spoken }) => {
      const call = async (
        method: string,
        params: { name?: string; uri?: string; arguments?: object },
      ) => {
        const response = await fetch('/api/mcp', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            accept: 'application/json, text/event-stream',
            'mcp-protocol-version': spoken,
            'mcp-method': method,
            'mcp-name': params.name ?? params.uri ?? '',
          },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method,
            params: {
              ...params,
              _meta: {
                'io.modelcontextprotocol/protocolVersion': spoken,
                'io.modelcontextprotocol/clientInfo': { name: 'guest', version: '1' },
                'io.modelcontextprotocol/clientCapabilities': {},
              },
            },
          }),
        });
        const { result } = await response.json();
        return result;
      };
      const show = (id: unknown) =>
        call('tools/call', {
          name: 'show_place',
          arguments: { place: id, language: 'es' },
        });

      const uri = 'ui://bpaz/place.html';
      const { contents } = await call('resources/read', { uri });
      const frame = document.createElement('iframe');
      frame.sandbox.add('allow-scripts');
      frame.style.cssText = 'width:680px;height:900px;border:0';
      const asked: string[] = [];
      Object.assign(window, { asked });
      const send = (message: object) =>
        frame.contentWindow?.postMessage({ jsonrpc: '2.0', ...message }, '*');
      window.addEventListener('message', ({ source, data }) => {
        if (source !== frame.contentWindow) return;
        const { id, method, params } = data;
        void (async () => {
          if (method === 'ui/initialize') {
            send({
              id,
              result: { hostCapabilities: capabilities, hostContext: { theme: 'dark' } },
            });
          } else if (method === 'ui/notifications/initialized') {
            send({ method: 'ui/notifications/tool-result', params: await show(first) });
          } else if (method === 'tools/call') {
            send({ id, result: await show(params.arguments.place) });
          } else if (id !== undefined) {
            asked.push(`${method} ${params.url ?? params.content[0].text}`);
            send({ id, result: {} });
          }
        })();
      });
      frame.srcdoc = contents[0].text;
      document.body.replaceChildren(frame);
    },
    { place, can, version },
  );
}

const asked = (page: Page) => page.evaluate(() => Reflect.get(window, 'asked'));

test('a place is seen in the assistant of somebody else, and leads to others (AGT-09)', async ({
  page,
}) => {
  await openCard(page, 'vigo', { openLinks: {}, serverTools: {}, updateModelContext: {} });
  const card = page.frameLocator('iframe');
  const title = card.getByRole('heading', { level: 1 });
  await expect(title).toHaveText('Vigo');
  await expect(card.locator('html')).toHaveAttribute('data-theme', 'dark');

  await card.getByRole('button', { name: 'Puente de Rande' }).click();
  await expect(title).toHaveText('Puente de Rande');
  await expect(title).toBeFocused();

  // The point of the lighthouse, on the drawing
  await card.locator('#map').evaluate((map: SVGSVGElement) => {
    const matrix = map.getScreenCTM();
    if (!matrix) throw new Error('The map is not on the screen');
    const { x, y } = new DOMPoint(-49.2, 6.3).matrixTransform(matrix);
    map.dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y, bubbles: true }));
  });
  await expect(title).toHaveText('El faro');

  await card.getByRole('button', { name: 'Abrir el mapa en 3D' }).click();
  await expect
    .poll(() => asked(page))
    .toEqual([
      expect.stringContaining('They are looking at Puente de Rande'),
      expect.stringContaining('They are looking at El faro'),
      'ui/open-link https://bpaz.dev/es/world/lighthouse',
    ]);
});

test('an assistant that does not let it ask opens the page (AGT-09)', async ({ page }) => {
  await openCard(page, 'tower', { openLinks: {} });
  await page.frameLocator('iframe').getByRole('button', { name: 'Vigo', exact: true }).click();
  await expect.poll(() => asked(page)).toEqual(['ui/open-link https://bpaz.dev/es/world/vigo']);
});
