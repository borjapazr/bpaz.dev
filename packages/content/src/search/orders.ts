import { type Action, type Locale, locales, type Page, placeIds } from '@bpaz/contracts';

import { placeTexts } from '../places/index.ts';
import { siteTexts } from '../site/index.ts';
import { plain } from './plain.ts';

/**
 * Orders Jen understands by herself: go somewhere, change the light, change the language.
 * They cost nothing, they are immediate, and they work with no server behind.
 *
 * Every pattern reads the three languages, because people do not always write in the one of the page.
 */
const wantsToGo =
  /\b(?:llevame|llevarme|levame|levarme|vamos|vete|ir|vuelve|volver|volve|abre|abreme|abrir|ensename|ensiname|muestrame|mostrame|entra|entrar|sube|subir|(?:quiero|quisiera|quero|gustaria|gustariame) ver|take me|bring me|go|open|show me|enter|to see|to visit)\b/;

const tooBright = /\b(?:too bright|demasiada luz|demasiado claro|moita luz|deslumbra)\b/;
const tooDark = /\b(?:too dark|demasiado oscuro|demasiado escuro)\b/;
const wantsLight =
  /\b(?:modo|tema|mode|theme|pon|ponlo|ponmelo|pono|ponmo|cambia|change|switch|make it|turn)\b/;
const dark = /\b(?:oscuro|oscura|escuro|escura|dark|noche|noite|night)\b/;
const light = /\b(?:claro|clara|light|dia|day)\b/;

const wantsLanguage =
  /\b(?:leer|leerlo|ler|lelo|read|pon|ponlo|pono|cambia|cambiar|change|switch|traduce|translate|prefiero|prefiro|quiero|quero|want)\b/;
const languages: readonly (readonly [Locale, RegExp])[] = [
  ['en', /\b(?:ingles|english)\b/],
  ['gl', /\b(?:gallego|galego|galician)\b/],
  ['es', /\b(?:castellano|castelan|espanol|spanish)\b/],
];

const pages: readonly (readonly [Page, RegExp])[] = [
  ['home', /\b(?:inicio|portada|home|start)\b/],
  ['writing', /\b(?:escritos|articulos|artigos|articles|writing|blog|posts)\b/],
  [
    'about',
    /\b(?:quien (?:es|eres|soy)|quen (?:e|es|son)|sobre (?:el|ti|borja)|about (?:him|you|borja)|curriculum|cv|trayectoria|traxectoria|career)\b/,
  ],
];
const wholeMap = /\b(?:mundo|mapa|world|map)\b/;

const article = /^(?:el|la|los|las|o|a|os|as|the) /;
const places = placeIds.map((id) => ({
  id,
  names: locales.map((locale) => plain(placeTexts[locale][id].name).replace(article, '')),
}));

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

export function orderIn(question: string): Action | null {
  const text = plain(question);
  const language = languageIn(text);
  if (language) return { type: 'set-language', language };
  const theme = themeIn(text);
  if (theme) return { type: 'set-theme', theme };
  if (!wantsToGo.test(text)) return null;
  const page = pages.find(([, name]) => name.test(text))?.[0];
  if (page) return { type: 'open-page', page };
  const words = ` ${text} `;
  const place = places.find(({ names }) => names.some((name) => words.includes(` ${name} `)));
  if (place) return { type: 'go-to-place', place: place.id };
  return wholeMap.test(text) ? { type: 'open-page', page: 'world' } : null;
}

/** What Jen says while she does it. */
export function answerToOrder(action: Action, locale: Locale): string {
  const { jen, navigation, world } = siteTexts[locale];
  if (action.type === 'go-to-place') return jen.going(placeTexts[locale][action.place].name);
  if (action.type === 'open-page') {
    return jen.going(action.page === 'world' ? world.title : navigation[action.page]);
  }
  return jen.done;
}
