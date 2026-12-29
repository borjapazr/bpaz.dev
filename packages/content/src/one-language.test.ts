import { type Locale, locales, placeIds } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import {
  connectPages,
  festivalTexts,
  makingTexts,
  placeTexts,
  privacyTexts,
  secretTexts,
  siteTexts,
  stampTexts,
} from './index.ts';

/**
 * Words that only one of the three languages has. Spanish and Galician are so close that a lost
 * word goes unnoticed for months, but not these.
 */
const only: Readonly<Record<Locale, string>> = {
  es: `el la los las y una uno muy hay sin hacer hace hizo hecho donde cuando quien bien tiempo tierra
    puede puedes también ahora siempre mucho mucha noche ciudad años otra otro otros su sus yo tres
    luego calle pueblo aquel aquella hasta según tiene tienes nadie agua abajo arriba
    lluvia niebla piedra piedras mejor hoy ayer mañana`,
  gl: `unha unhas cunha dunha nunha non moi hai sen facer fai fixo feito onde cando quen ben tempo
    pode podes tamén agora sempre moito moita noite cidade anos outra outro outros seu seus eu tres
    logo rúa vila aquel aquela ata segundo tes teño ninguén auga abaixo arriba chuvia néboa
    pedra pedras mellor hoxe onte mañá ao aos polo pola do xa máis`,
  en: `the and of to with is are was were from this that these by for you your his her she it on at we
    an be been have do does not what where who when how there here`,
};
const words = (text: string) => text.toLowerCase().match(/[\p{L}]+/gu) ?? [];
const marks = Object.fromEntries(
  locales.map((locale) => {
    const others = new Set(
      locales.filter((other) => other !== locale).flatMap((other) => words(only[other])),
    );
    return [locale, new Set(words(only[locale]).filter((word) => !others.has(word)))];
  }),
);

/** The words of a text that do not belong to its language. */
const strangersIn = (text: string, locale: Locale) =>
  words(text).filter((word) =>
    locales.some((other) => other !== locale && marks[other]?.has(word)),
  );

/** Every text inside something, with the way to it. What is a function is called as the site does. */
function textsOf(value: unknown, path = ''): { path: string; text: string }[] {
  if (typeof value === 'function') return textsOf(value('7', '9'), path);
  if (typeof value === 'string') return [{ path, text: value }];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, inside]) => textsOf(inside, `${path}.${key}`));
}

describe('one language at a time (CNT-01)', () => {
  it.each(locales)('in %s there is no word of the other two', (locale) => {
    const all = [
      ...textsOf(siteTexts[locale], 'site'),
      ...textsOf(makingTexts[locale], 'making'),
      ...textsOf(privacyTexts[locale], 'privacy'),
      ...textsOf(connectPages[locale].sections, 'connect'),
      ...textsOf(festivalTexts[locale], 'festival'),
      ...textsOf(secretTexts[locale], 'secret'),
      ...textsOf(stampTexts[locale], 'stamp'),
      ...placeIds.flatMap((id) => textsOf(placeTexts[locale][id], id)),
    ];
    const strangers = all.flatMap(({ path, text }) =>
      strangersIn(text, locale).map((word) => `${path}: ${word}`),
    );
    expect(strangers).toEqual([]);
  });

  it.each([
    ['es', 'Un hórreo garda a colleita cando chove moito', ['cando', 'moito']],
    ['gl', 'O hórreo guarda la cosecha y el maíz', ['la', 'y', 'el']],
    ['en', 'The horreo keeps the harvest, y nada más', ['y']],
  ] as const)('in %s it would notice', (locale, text, found) => {
    expect(strangersIn(text, locale)).toEqual(expect.arrayContaining([...found]));
  });
});
