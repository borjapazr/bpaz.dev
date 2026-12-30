import {
  type Action,
  type ActionOf,
  type FestivalId,
  type Locale,
  locales,
  type Page,
  type PlaceId,
  placeIds,
} from '@bpaz/contracts';

import { findArticle } from '../articles/library.ts';
import { festivalTexts } from '../festivals/index.ts';
import { makingTexts } from '../making/index.ts';
import { connectPages } from '../pages/index.ts';
import { placeTexts } from '../places/index.ts';
import { privacyTexts } from '../privacy/index.ts';
import { secretTexts } from '../secrets/index.ts';
import { siteTexts } from '../site/index.ts';
import { visitTexts } from '../visit/index.ts';
import { plain } from './plain.ts';

/**
 * Orders Jen understands by herself: go somewhere, change the light, change the language.
 * They cost nothing, they are immediate, and they work with no server behind.
 *
 * Every pattern reads the three languages, because people do not always write in the one of the page.
 */
const wantsToGo =
  /\b(?:llevame|llevarme|levame|levarme|vamos|vete|ir|vuelve|volver|volve|abre|abreme|abrir|ensename|ensiname|muestrame|mostrame|entra|entrar|sube|subir|(?:quiero|quisiera|quero|gustaria|gustariame) ver|take me|bring me|go|open|show me|enter|to see|to visit)\b/;

type Sky = ActionOf<'set-sky'>;

const tooBright = /\b(?:too bright|demasiada luz|demasiado claro|moita luz|deslumbra)\b/;
const tooDark = /\b(?:too dark|demasiado oscuro|demasiado escuro)\b/;
const wantsLight =
  /\b(?:modo|tema|mode|theme|pon|ponlo|ponmelo|pono|ponmo|cambia|change|switch|make it|turn)\b/;
const dark = /\b(?:oscuro|oscura|escuro|escura|dark|noche|noite|night)\b/;
const light = /\b(?:claro|clara|light|dia|day)\b/;

/** The sky of the map: what is asked for, and what it is asked with. */
const skies: readonly (readonly [Partial<Pick<Sky, 'moment' | 'weather'>>, RegExp])[] = [
  [{ moment: 'sunrise' }, /\b(?:amanecer|amencer|alba|sunrise|dawn)\b/],
  [{ moment: 'sunset' }, /\b(?:atardecer|puesta de sol|solpor|posta de sol|sunset|dusk)\b/],
  [{ weather: 'storm' }, /\b(?:temporal|tormenta|treboada|storm)\b/],
  [{ weather: 'fog' }, /\b(?:niebla|neboa|fog)\b/],
  [{ weather: 'rain' }, /\b(?:lluvia|llueva|chuvia|chova|rain)\b/],
  [{ weather: 'clear' }, /\b(?:despejado|despexado|sol|clear sky|sunny)\b/],
];
const wantsSky =
  /^(?:(?:pon|ponme|haz|que|quiero|quiero ver|quero|quero ver|fai|ensename|ensiname|muestrame|mostrame|show me|make it|i want|give me|let it) )(?:que )?(?:haya |haxa |un |una |unha |el |la |o |a |the |some )*(?:[a-z]+ ?){1,3}$/;

/** "Stop the rain" asks for the sky without anything on it. */
const wantsItToStop =
  /^(?:quita|quitale|quitame|para|que pare|saca|sacalle|fuera|fora|stop|remove|no more) (?:de |la |el |a |o |the )*(?:lluvia|chuvia|nubes|nubens|niebla|neboa|tormenta|treboada|temporal|rain|clouds|fog|storm)$/;

const festivals: readonly (readonly [FestivalId, RegExp])[] = [
  ['christmas', /\b(?:navidad|nadal|christmas)\b/],
  ['carnival', /\b(?:carnaval|entroido|carnival)\b/],
  ['san-juan', /\b(?:san juan|san xoan|hogueras?|cacharelas?|bonfires?|saint john)\b/],
  ['samain', /\b(?:samain|halloween|calabazas?|calacus|pumpkins?)\b/],
  ['magosto', /\b(?:magosto|castanas?|chestnuts?)\b/],
  ['corn', /\b(?:maiz alto|millo alto|tall corn)\b/],
  ['grape-harvest', /\b(?:vendimia|vendima|grape harvest)\b/],
];

const wantsLanguage =
  /\b(?:leer|leerlo|ler|lelo|read|pon|ponlo|pono|cambia|cambiar|change|switch|traduce|translate|prefiero|prefiro|quiero|quero|want)\b/;
const languages: readonly (readonly [Locale, RegExp])[] = [
  ['en', /\b(?:ingles|english)\b/],
  ['gl', /\b(?:gallego|galego|galician)\b/],
  ['es', /\b(?:castellano|castelan|espanol|spanish)\b/],
];

const pages: readonly (readonly [Page, RegExp])[] = [
  ['home', /\b(?:inicio|portada|home|start)\b/],
  ['making', /\b(?:como esta hecha|como esta feita|how (?:it|this) is made|trailer)\b/],
  ['privacy', /\b(?:privacidad|privacidade|privacy)\b/],
  ['connect', /\b(?:conectar|conectarme|conectarse|integrar|integracion|connect|integrate)\b/],
  ['writing', /\b(?:escritos|articulos|artigos|articles|writing|blog|posts)\b/],
  [
    'about',
    /\b(?:quien (?:es|eres|soy)|quen (?:e|es|son)|sobre (?:el|ti|borja)|about (?:him|you|borja)|curriculum|cv|trayectoria|traxectoria|career)\b/,
  ],
];
/** Only when nothing else is asked: a tour "of the places about AI" is for somebody who thinks. */
const wantsTour =
  /^(?:(?:hazme|dame|quiero|empieza|empezar|vamos de|faime|dame|quero|comeza|give me|take me on|start) )?(?:(?:la|una|un|a|unha|the) )?(?:ruta|tour|paseo|recorrido|percorrido|visita guiada|guided tour)$|^(?:show me around|ensename esto|ensiname isto)$/;

/** And the short way of asking for it: "show me the best", but not "the best he has written". */
const wantsTheBest =
  /\b(?:lo mejor|o mellor|the best|the highlights)(?: (?:del|de la|do|da|of the|of this) (?:mapa|mundo|web|sitio|map|world|site))?$/;

const guidedVisit: Action = { type: 'start-tour', stops: [] };

const wholeMap = /\b(?:mundo|mapa|world|map)\b/;

const article = /^(?:el|la|los|las|o|a|os|as|the) /;
const places = placeIds.map((id) => ({
  id,
  names: locales.map((locale) => plain(placeTexts[locale][id].name).replace(article, '')),
}));

/** "Take me to Vigo and make it rain" are two, and only the first one would be done: that needs a head. */
const several =
  /\b(?:y|e|and|then|luego|despues|logo|ademas|tamen|tambien|also) (?:.*\b)?(?:pon|ponme|ponlo|pono|haz|que|acercate|acerca|achegate|achega|alejate|afastate|gira|xira|sube|baja|cambia|lanza|enciende|acende|fai|make|put|come|turn|light|change|zoom|go|show|let)\b/;

const nightOrDay = /\b(?:de noche|de noite|at night|by night|de dia|by day)\b/;

function placeIn(text: string): PlaceId | undefined {
  const words = ` ${text} `;
  return places.find(({ names }) => names.some((name) => words.includes(` ${name} `)))?.id;
}

/** "Show me Vigo in the rain" has a place and a sky, with nothing between them that says that they are two. */
function isPlaceUnderSky(text: string): boolean {
  const hasSky = nightOrDay.test(text) || skies.some(([, name]) => name.test(text));
  return hasSky && placeIn(text) !== undefined;
}

function themeIn(text: string): 'light' | 'dark' | null {
  if (tooBright.test(text)) return 'dark';
  if (tooDark.test(text)) return 'light';
  if (!wantsLight.test(text)) return null;
  if (dark.test(text)) return 'dark';
  return light.test(text) ? 'light' : null;
}

function languageIn(text: string): Locale | null {
  const named = languages.find(([, name]) => name.test(text))?.[0];
  if (!named) return null;
  // "In English, please" is an order. "Does he speak English?" is a question
  return wantsLanguage.test(text) || text.split(' ').length <= 3 ? named : null;
}

function skyIn(text: string): Action | null {
  if (wantsItToStop.test(text)) return { type: 'set-sky', moment: null, weather: 'clear' };
  if (!wantsSky.test(text)) return null;
  const found = skies.find(([, name]) => name.test(text))?.[0];
  return found ? { type: 'set-sky', moment: null, weather: null, ...found } : null;
}

export function orderIn(question: string): Action | null {
  const text = plain(question);
  if (several.test(text) || isPlaceUnderSky(text)) return null;
  const language = languageIn(text);
  if (language) return { type: 'set-language', language };
  const theme = themeIn(text);
  if (theme) return { type: 'set-theme', theme };
  const sky = skyIn(text);
  if (sky) return sky;
  if (wantsTour.test(text)) return guidedVisit;
  if (!wantsToGo.test(text)) return null;
  if (wantsTheBest.test(text)) return guidedVisit;
  const festival = festivals.find(([, name]) => name.test(text))?.[0];
  if (festival) return { type: 'show-festival', festival };
  const page = pages.find(([, name]) => name.test(text))?.[0];
  if (page) return { type: 'open-page', page };
  const place = placeIn(text);
  if (place) return { type: 'go-to-place', place };
  return wholeMap.test(text) ? { type: 'open-page', page: 'world' } : null;
}

/** The name of what an action takes to. Null for the ones that are not somewhere: the theme, or a turn of the map. */
export function whereItLeads(action: Action, locale: Locale): string | null {
  const { jen, navigation, world } = siteTexts[locale];
  switch (action.type) {
    case 'go-to-place':
      return placeTexts[locale][action.place].name;
    case 'start-tour':
      return action.stops.length === 0
        ? visitTexts[locale].name
        : jen.tour.stops(action.stops.length);
    case 'show-festival':
      return festivalTexts[locale][action.festival].name;
    case 'open-page':
      if (action.page === 'world') return world.title;
      if (action.page === 'making') return makingTexts[locale].title;
      if (action.page === 'privacy') return privacyTexts[locale].title;
      if (action.page === 'connect') return connectPages[locale].title;
      return navigation[action.page];
    case 'open-article':
      return findArticle(action.slug, locale, { drafts: true })?.title ?? null;
    case 'show-secret':
      return secretTexts[locale][action.secret].name;
    case 'show-buoys':
      return world.buoys.title;
    case 'move-map':
    case 'follow-tour':
    case 'celebrate':
    case 'set-language':
    case 'set-theme':
    case 'set-sky':
      return null;
  }
}

/** What Jen says while she does it. */
export function answerToOrder(action: Action, locale: Locale): string {
  const { jen } = siteTexts[locale];
  const where = whereItLeads(action, locale);
  return where === null ? jen.done : jen.going(where);
}
