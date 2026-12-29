import { placeTexts, siteTexts } from '@bpaz/content';
import { type Locale, locales, type PlaceId, placeIds } from '@bpaz/contracts';
import { coastline, placesOnMap } from '@bpaz/map-data';

import { identity } from '../identity.ts';

/** Those that somebody from here would look for first. From each one there is a way to the ones near it. */
const towns: readonly PlaceId[] = [
  'lighthouse',
  'coruna',
  'arteixo',
  'ordes',
  'frades',
  'santiago',
  'vigo',
];

const words: Readonly<Record<Locale, Readonly<Record<'open' | 'map' | 'far', string>>>> = {
  es: { open: 'Abrir el mapa en 3D', map: 'Pulsa otro punto del mapa', far: 'Más lejos' },
  gl: { open: 'Abrir o mapa en 3D', map: 'Preme outro punto do mapa', far: 'Máis lonxe' },
  en: { open: 'Open the map in 3D', map: 'Press another point of the map', far: 'Further away' },
};

const known = {
  name: identity.name,
  version: identity.version,
  places: placeIds.map((id) => ({ id, x: placesOnMap[id].wide.x, y: placesOnMap[id].wide.z })),
  towns,
  texts: Object.fromEntries(
    locales.map((locale) => [
      locale,
      {
        ...words[locale],
        near: siteTexts[locale].world.near,
        names: Object.fromEntries(placeIds.map((id) => [id, placeTexts[locale][id].name])),
      },
    ]),
  ),
};

/** Nothing of what goes inside a script can close it. */
const inside = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c');

/** The colours, the letters and the corners of the site: docs/design/system.md. */
const style = `
:root {
  color-scheme: light;
  --paper: #f1f5fb; --raised: #fff; --ink: #15389b; --text: #0e2256; --soft: #46578c; --line: #15389b2e; --sun: #ffcd2e;
}
:root[data-theme='dark'] {
  color-scheme: dark;
  --paper: #0e2b7c; --raised: #143591; --ink: #f3f7ff; --text: #f3f7ff; --soft: #c3d2fb; --line: #ffffff3a;
}
* { box-sizing: border-box; margin: 0; }
body { font: 16px/1.5 'Bricolage Grotesque', var(--font-sans, system-ui), sans-serif; color: var(--text); background: transparent; }
main { display: grid; overflow: hidden; background: var(--raised); border: 2px solid var(--ink); border-radius: 12px; }
main:not([data-ready]) { visibility: hidden; }
@media (width >= 520px) { main { grid-template-columns: 5fr 6fr; } }
figure { position: relative; display: grid; place-items: center; min-height: 210px; padding: 12px; background: var(--paper); }
svg { display: block; width: 100%; max-height: 340px; cursor: pointer; touch-action: manipulation; }
.land { fill: var(--raised); stroke: var(--ink); stroke-width: 1.1; stroke-linejoin: round; }
.place { fill: var(--ink); }
.here { fill: var(--sun); stroke: var(--ink); stroke-width: 1.4; transition: cx .5s ease, cy .5s ease; }
.ring { fill: none; stroke: var(--sun); stroke-width: 1.6; transition: cx .5s ease, cy .5s ease; }
@media (prefers-reduced-motion: reduce) { .here, .ring { transition: none; } }
figcaption { position: absolute; bottom: 8px; left: 16px; font-size: 14px; color: var(--soft); }
section { display: flex; flex-direction: column; gap: 12px; padding: 16px 20px 20px; border-top: 2px solid var(--line); }
@media (width >= 520px) { section { border-top: 0; border-left: 2px solid var(--line); } }
h1 { font: 900 28px/1.1 Piazzolla, Georgia, serif; color: var(--ink); text-wrap: balance; }
#text { display: grid; gap: 12px; text-wrap: pretty; }
h2 { font-size: 14px; font-weight: 700; color: var(--ink); }
ul { display: flex; flex-wrap: wrap; gap: 8px; padding: 0; margin-top: 8px; list-style: none; }
button { min-height: 32px; padding: 4px 12px; font: 600 14px/1.3 inherit; font-family: inherit; color: var(--text); cursor: pointer; background: transparent; border: 1.5px solid var(--line); border-radius: 6px; }
button:hover { border-color: var(--ink); }
:focus-visible { outline: 3px solid var(--sun); outline-offset: 2px; }
.open { align-self: start; min-height: 44px; padding: 8px 20px; font-size: 16px; color: #0e2256; background: var(--sun); border-color: #0e2256; border-radius: 8px; }
main[aria-busy='true'] section { opacity: .55; }
`;

/**
 * How it speaks with the application where it is: https://github.com/modelcontextprotocol/ext-apps, version 2026-01-26.
 * It is written by hand because the library weighs forty times more than all of this.
 */
const script = `
const $ = (id) => document.getElementById(id);
const waiting = new Map();
let count = 0, can = {}, now = { place: '', language: 'en', url: '' };
const post = (message) => parent.postMessage({ jsonrpc: '2.0', ...message }, '*');
const tell = (method, params = {}) => post({ method, params });
const ask = (method, params) => new Promise((resolve, reject) => {
  const id = ++count;
  waiting.set(id, { resolve, reject });
  post({ id, method, params });
});

const chip = ({ place, name }) => {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = name;
  button.onclick = () => go(place);
  item.append(button);
  return item;
};
function draw(shown) {
  if (!shown || !shown.place) return;
  now = shown;
  const text = known.texts[now.language];
  const { x, y } = known.places.find(({ id }) => id === now.place);
  document.documentElement.lang = now.language;
  for (const mark of document.querySelectorAll('.here, .ring')) {
    mark.setAttribute('cx', x);
    mark.setAttribute('cy', y);
  }
  $('name').textContent = now.name;
  $('text').replaceChildren(...now.text.map((said) => Object.assign(document.createElement('p'), { textContent: said })));
  $('near-title').textContent = text.near;
  $('near').replaceChildren(...now.near.map(chip));
  $('far-title').textContent = text.far;
  const isNear = new Set([now.place, ...now.near.map(({ place }) => place)]);
  $('far').replaceChildren(...known.towns.filter((id) => !isNear.has(id)).map((place) => chip({ place, name: text.names[place] })));
  $('hint').textContent = text.map;
  $('open').textContent = text.open;
  $('card').dataset.ready = '';
}
async function go(place) {
  if (place === now.place) return;
  // An application that does not let it ask for more still knows how to open a page
  if (!can.serverTools) return open(place);
  $('card').setAttribute('aria-busy', 'true');
  try {
    const { structuredContent } = await ask('tools/call', { name: 'show_place', arguments: { place, language: now.language } });
    draw(structuredContent);
    $('name').focus();
    // So that "tell me more about this one" means something
    if (can.updateModelContext) await ask('ui/update-model-context', { content: [{ type: 'text', text: 'They are looking at ' + now.name + ': ' + now.url }] });
  } catch {
    // They stay where they were
  } finally {
    $('card').removeAttribute('aria-busy');
  }
}
const open = (place) => ask('ui/open-link', { url: now.url.replace(/[^/]+$/, place) }).catch(() => null);
$('open').onclick = () => open(now.place);

$('map').onclick = ({ clientX, clientY }) => {
  const point = new DOMPoint(clientX, clientY).matrixTransform($('map').getScreenCTM().inverse());
  const away = ({ x, y }) => Math.hypot(x - point.x, y - point.y);
  const [nearest] = known.places.toSorted((one, other) => away(one) - away(other));
  if (away(nearest) < 14) go(nearest.id);
};

const dress = (context) => {
  if (context && context.theme) document.documentElement.dataset.theme = context.theme;
};
addEventListener('message', ({ source, data }) => {
  if (source !== parent || !data || data.jsonrpc !== '2.0') return;
  if (data.method === undefined) {
    const one = waiting.get(data.id);
    waiting.delete(data.id);
    if (one) data.error ? one.reject(new Error(data.error.message)) : one.resolve(data.result);
  } else if (data.method === 'ui/notifications/tool-result') draw(data.params.structuredContent);
  else if (data.method === 'ui/notifications/host-context-changed') dress(data.params);
  else if (data.id !== undefined) post({ id: data.id, result: {} });
});
new ResizeObserver(() => {
  const { width, height } = $('card').getBoundingClientRect();
  tell('ui/notifications/size-changed', { width: Math.ceil(width), height: Math.ceil(height) });
}).observe($('card'));
ask('ui/initialize', {
  protocolVersion: '2026-01-26',
  appInfo: { name: known.name, version: known.version },
  appCapabilities: {},
}).then(({ hostCapabilities, hostContext }) => {
  can = hostCapabilities;
  dress(hostContext);
  tell('ui/notifications/initialized');
});
`;

/** The land with some sea around it, in metres of the map. */
const seen = '-58 -116 167 224';

/** The whole page: a country drawn in ink, and what there is to say of one of its places. */
export const placeCard = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>bpaz.dev</title>
<style>${style}</style>
</head>
<body>
<main id="card">
<figure>
<svg id="map" viewBox="${seen}" aria-hidden="true">
<path class="land" d="${coastline}"/>
${known.places.map(({ x, y }) => `<circle class="place" cx="${x}" cy="${y}" r="1.7"/>`).join('')}
<circle class="ring" r="8"/><circle class="here" r="4"/>
</svg>
<figcaption id="hint"></figcaption>
</figure>
<section>
<h1 id="name" tabindex="-1"></h1>
<div id="text"></div>
<button id="open" class="open" type="button"></button>
<nav aria-labelledby="near-title"><h2 id="near-title"></h2><ul id="near"></ul></nav>
<nav aria-labelledby="far-title"><h2 id="far-title"></h2><ul id="far"></ul></nav>
</section>
</main>
<script>const known = ${inside(known)};${script}</script>
</body>
</html>`;
